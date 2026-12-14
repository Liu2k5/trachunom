package com.liu.trachunom.endpoint.api;

import com.liu.trachunom.dto.ImageMediaDto;
import com.liu.trachunom.dto.MediaMarkDto;
import com.liu.trachunom.entity.evidence.Image;
import com.liu.trachunom.entity.evidence.Mark;
import com.liu.trachunom.entity.evidence.Source;
import com.liu.trachunom.service.entity.EntityService;
import com.liu.trachunom.service.evidence.ImageService;
import com.liu.trachunom.service.evidence.MarkService;
import com.liu.trachunom.service.media.MediaStorageService;
import com.liu.trachunom.service.media.StorageBucket;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * API công khai của ảnh dẫn chứng: chuyển tiếp tệp từ kho R2 và cung cấp thông
 * tin ảnh gốc kèm các vùng đánh dấu cho trang xem ảnh {@code /media}.
 */
@RestController
@RequestMapping("/api/media")
@RequiredArgsConstructor
public class MediaApi {

    private final MediaStorageService storage;
    private final ImageService imageService;
    private final MarkService markService;
    private final EntityService entityService;

    /** Chuyển một đối tượng trong kho R2 ra trình duyệt (`/api/media/files/origin/...`). */
    @GetMapping("/files/{bucket}/{*key}")
    public ResponseEntity<byte[]> file(@PathVariable("bucket") String bucketName,
                                       @PathVariable("key") String rawKey) {
        StorageBucket bucket = StorageBucket.fromSlug(bucketName);
        String key = MediaStorageService.keyFromPath(rawKey);
        if (bucket == null || key == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không có tệp này");
        }
        byte[] data = storage.download(bucket, key);
        if (data == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không có tệp này");
        }
        String contentType = storage.contentTypeOf(bucket, key);
        return ResponseEntity.ok()
                .contentType(contentType == null || contentType.isBlank()
                        ? MediaType.APPLICATION_OCTET_STREAM
                        : MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                .body(data);
    }

    /** Ảnh gốc kèm toạ độ các vùng đánh dấu, dùng cho trang `/media`. */
    @GetMapping("/images/{id}")
    public ImageMediaDto image(@PathVariable("id") Long id) {
        Image image = imageService.findById(id);
        if (image == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh " + id);
        }
        Source source = image.getSource();
        List<MediaMarkDto> marks = markService.findByImageId(id).stream()
                .filter(Objects::nonNull)
                .filter(mark -> mark.getId() != null && mark.getEntity() != null)
                .sorted(Comparator
                        .comparing((Mark mark) -> mark.getY() == null ? 0 : mark.getY())
                        .thenComparing(mark -> mark.getX() == null ? 0 : mark.getX()))
                .map(mark -> {
                    Long entityId = mark.getEntity().getId();
                    String qngu = entityService.getQnguStringById(entityId);
                    String hnom = entityService.getHnomStringById(entityId);
                    String label = ((hnom == null ? "" : hnom) + " " + (qngu == null ? "" : qngu)).trim();
                    return new MediaMarkDto(
                            mark.getId(),
                            entityId,
                            label.isBlank() ? "#" + entityId : label,
                            mark.getX(),
                            mark.getY(),
                            mark.getWidth(),
                            mark.getHeight(),
                            mark.getCropLink());
                })
                .toList();
        return new ImageMediaDto(
                image.getId(),
                image.getLink(),
                source == null ? null : source.getId(),
                source == null ? null : source.getNameQngu(),
                source == null ? null : source.getNameHnom(),
                source == null ? null : source.getAuthorQngu(),
                source == null ? null : source.getWriterQngu(),
                source == null ? null : source.getFullNameQngu(),
                image.getPage(),
                marks);
    }
}
