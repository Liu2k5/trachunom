package com.liu.trachunom.service.media;

import com.liu.trachunom.entity.evidence.Image;
import com.liu.trachunom.entity.evidence.Mark;
import com.liu.trachunom.entity.evidence.Source;
import com.liu.trachunom.repository.ImageRepository;
import com.liu.trachunom.service.evidence.ImageService;
import com.liu.trachunom.service.evidence.MarkService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;

/**
 * Nghiệp vụ cho ảnh dẫn chứng tự tải lên: lưu ảnh gốc vào kho
 * {@link StorageBucket#ORIGIN}, cắt lại ảnh nhỏ trong
 * {@link StorageBucket#CROPPED} và dọn dẹp các đối tượng khi xoá.
 * <p>
 * Mỗi ảnh ứng với một cặp (nguồn, trang) nên khóa lưu trên kho được đặt theo
 * đúng cặp đó: tải lại cùng một trang sẽ ghi đè ảnh cũ thay vì tạo bản trùng.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EvidenceMediaService {

    private final ImageService imageService;
    private final ImageRepository imageRepository;
    private final MarkService markService;
    private final MediaStorageService storage;
    private final ImageCropService cropService;

    /** Ảnh đã có của một trang trong một nguồn (nếu có). */
    public Image findBySourceAndPage(Long sourceId, Integer page) {
        if (sourceId == null || page == null) {
            return null;
        }
        return imageRepository.findBySource_IdAndPage(sourceId, page).orElse(null);
    }

    /**
     * Tải ảnh của một trang lên kho gốc. Nếu (nguồn, trang) đã có ảnh thì thay
     * ảnh cho bản ghi đó, ngược lại tạo bản ghi mới.
     */
    @Transactional
    public Image upload(Source source, Integer page, MultipartFile file) {
        if (source == null || source.getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu nguồn của ảnh");
        }
        if (page == null || page <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trang phải là số nguyên dương");
        }
        byte[] data = read(file);
        Image image = findBySourceAndPage(source.getId(), page);
        if (image == null) {
            image = Image.builder()
                    .source(source)
                    .page(page)
                    .build();
        }
        String key = originKey(image, source.getId(), page);
        String previous = MediaStorageService.keyOf(StorageBucket.ORIGIN, image.getLink());
        image.setLink(storage.upload(StorageBucket.ORIGIN, key, data, contentTypeOf(file)));
        Image saved = imageService.save(image);
        // Ảnh gốc đổi thì các vùng đánh dấu phải được cắt lại
        recropImage(saved);
        if (previous != null && !previous.equals(key)) {
            storage.delete(StorageBucket.ORIGIN, previous);
        }
        return saved;
    }

    /** Thay tệp ảnh cho một bản ghi ảnh đã có (giữ nguyên nguồn và trang). */
    @Transactional
    public Image replace(Image image, MultipartFile file) {
        if (image == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh");
        }
        Long sourceId = image.getSource() == null ? null : image.getSource().getId();
        String key = originKey(image, sourceId, image.getPage());
        image.setLink(storage.upload(StorageBucket.ORIGIN, key, read(file), contentTypeOf(file)));
        Image saved = imageService.save(image);
        recropImage(saved);
        return saved;
    }

    /** Cắt lại toàn bộ ảnh nhỏ của các vùng đánh dấu trên một ảnh. Trả về số vùng đã cắt. */
    @Transactional
    public int recropImage(Image image) {
        if (image == null || image.getId() == null) {
            return 0;
        }
        int cropped = 0;
        List<Mark> marks = markService.findByImageId(image.getId());
        for (Mark mark : marks) {
            if (mark == null || mark.getId() == null) {
                continue;
            }
            String cropLink = cropService.cropAndUpload(image, mark);
            if (cropLink != null) {
                mark.setCropLink(cropLink);
                markService.save(mark);
                cropped++;
            }
        }
        return cropped;
    }

    /** Xoá ảnh: bỏ các vùng đánh dấu, ảnh nhỏ và ảnh gốc trên kho. */
    @Transactional
    public void delete(Long imageId) {
        Image image = imageService.findById(imageId);
        if (image == null) {
            return;
        }
        List<Mark> marks = markService.findByImageId(imageId);
        for (Mark mark : marks) {
            if (mark == null || mark.getId() == null) {
                continue;
            }
            cropService.deleteCrop(imageId, mark.getId().getEntityId());
            markService.deleteById(mark.getId());
        }
        String key = MediaStorageService.keyOf(StorageBucket.ORIGIN, image.getLink());
        if (key != null) {
            storage.delete(StorageBucket.ORIGIN, key);
        }
        imageService.delete(imageId);
    }

    /** Khóa lưu ảnh gốc: giữ khóa cũ nếu ảnh đã nằm trong kho, ngược lại đặt theo (nguồn, trang). */
    private String originKey(Image image, Long sourceId, Integer page) {
        String existing = MediaStorageService.keyOf(StorageBucket.ORIGIN, image.getLink());
        if (existing != null) {
            return existing;
        }
        return "pages/" + (sourceId == null ? "unknown" : sourceId) + "-" + (page == null ? "0" : page);
    }

    private static byte[] read(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chưa chọn tệp ảnh");
        }
        try {
            return file.getBytes();
        } catch (IOException cause) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Không đọc được tệp ảnh: " + cause.getMessage());
        }
    }

    private static String contentTypeOf(MultipartFile file) {
        String contentType = file == null ? null : file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            String name = file == null || file.getOriginalFilename() == null
                    ? ""
                    : file.getOriginalFilename().toLowerCase();
            if (name.endsWith(".png")) {
                return "image/png";
            }
            if (name.endsWith(".webp")) {
                return "image/webp";
            }
            if (name.endsWith(".gif")) {
                return "image/gif";
            }
            return "image/jpeg";
        }
        return contentType;
    }
}
