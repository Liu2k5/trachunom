package com.liu.trachunom.endpoint.api;

import com.liu.trachunom.dto.ImageDto;
import com.liu.trachunom.entity.evidence.Image;
import com.liu.trachunom.entity.evidence.Source;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.service.evidence.ImageService;
import com.liu.trachunom.service.evidence.SourceService;
import com.liu.trachunom.service.media.EvidenceMediaService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/**
 * Tải ảnh dẫn chứng lên kho Cloudflare R2 và quản lý tệp của các ảnh đã có.
 * <p>
 * Chỉ đăng ký khi bật {@code app.api.update.enabled=true} (giống {@link AdminApi}).
 * Việc thêm/sửa/xoá bản ghi ảnh vẫn đi qua {@code /api/admin/images}; ở đây chỉ
 * xử lý phần tệp: tải lên, thay tệp, cắt lại ảnh nhỏ và xoá kèm tệp.
 */
@RestController
@RequestMapping("/api/admin/media")
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.api.update.enabled", havingValue = "true")
public class MediaAdminApi {

    private final EvidenceMediaService mediaService;
    private final ImageService imageService;
    private final SourceService sourceService;
    private final EntityMapper entityMapper;

    /**
     * Tải ảnh của một trang tư liệu: chọn nguồn, nhập số trang rồi gửi tệp.
     * Nếu (nguồn, trang) đã có ảnh thì ảnh cũ được thay thế.
     */
    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ImageDto uploadImage(@RequestParam("sourceId") Long sourceId,
                                @RequestParam("page") Integer page,
                                @RequestParam("file") MultipartFile file) {
        Source source = sourceService.findById(sourceId);
        if (source == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy nguồn " + sourceId);
        }
        Image saved = mediaService.upload(source, page, file);
        return entityMapper.toImageDto(saved);
    }

    /** Thay tệp ảnh của một trang đã có (giữ nguyên nguồn, số trang). */
    @PutMapping(value = "/images/{id}/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ImageDto replaceImageFile(@PathVariable("id") Long id,
                                     @RequestParam("file") MultipartFile file) {
        Image image = imageService.findById(id);
        if (image == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh " + id);
        }
        Image saved = mediaService.replace(image, file);
        return entityMapper.toImageDto(saved);
    }

    /** Cắt lại toàn bộ ảnh nhỏ của các vùng đánh dấu trên một ảnh gốc. */
    @PostMapping("/images/{id}/crop")
    public Map<String, Object> recrop(@PathVariable("id") Long id) {
        Image image = imageService.findById(id);
        if (image == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh " + id);
        }
        int cropped = mediaService.recropImage(image);
        return Map.of("imageId", id, "cropped", cropped);
    }

    /** Xoá ảnh cùng các vùng đánh dấu và tệp trên kho. */
    @DeleteMapping("/images/{id}")
    public void deleteImage(@PathVariable("id") Long id) {
        mediaService.delete(id);
    }
}
