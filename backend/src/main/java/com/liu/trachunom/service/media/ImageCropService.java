package com.liu.trachunom.service.media;

import com.liu.trachunom.entity.evidence.Image;
import com.liu.trachunom.entity.evidence.Mark;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;

/**
 * Cắt ảnh nhỏ từ ảnh gốc theo vùng đánh dấu của một chữ và lưu vào kho
 * {@link StorageBucket#CROPPED} để hiển thị ở trang chi tiết thực thể.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ImageCropService {

    /** Tiền tố khóa của ảnh cắt trong kho. */
    private static final String CROP_PREFIX = "marks/";

    private final MediaStorageService storage;

    /** Khóa của ảnh cắt ứng với một vùng đánh dấu (mỗi vùng một ảnh riêng). */
    public static String cropKey(Mark mark) {
        Long imageId = mark.getImage() == null ? null : mark.getImage().getId();
        Long entityId = mark.getEntity() == null ? null : mark.getEntity().getId();
        return CROP_PREFIX + imageId + "-" + entityId + "-" + mark.getId() + ".png";
    }

    /**
     * Cắt vùng đánh dấu khỏi ảnh gốc, tải lên kho ảnh nhỏ và trả về đường dẫn.
     * Trả {@code null} nếu không cắt được (ảnh lỗi, vùng trống, kho chưa sẵn sàng).
     */
    public String cropAndUpload(Image image, Mark mark) {
        if (image == null || image.getId() == null || mark == null
                || mark.getId() == null) {
            return null;
        }
        try {
            byte[] original = loadOriginal(image.getLink());
            if (original == null || original.length == 0) {
                return null;
            }
            BufferedImage source = ImageIO.read(new ByteArrayInputStream(original));
            if (source == null) {
                return null;
            }
            int x = mark.getX() == null ? 0 : Math.max(0, mark.getX());
            int y = mark.getY() == null ? 0 : Math.max(0, mark.getY());
            int width = mark.getWidth() == null ? 0 : mark.getWidth();
            int height = mark.getHeight() == null ? 0 : mark.getHeight();
            if (width <= 0 || height <= 0 || x >= source.getWidth() || y >= source.getHeight()) {
                return null;
            }
            width = Math.min(width, source.getWidth() - x);
            height = Math.min(height, source.getHeight() - y);
            if (width <= 0 || height <= 0) {
                return null;
            }

            BufferedImage crop = source.getSubimage(x, y, width, height);
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            ImageIO.write(crop, "png", output);
            String key = cropKey(mark);
            String link = storage.upload(StorageBucket.CROPPED, key, output.toByteArray(), "image/png");
            // Dọn ảnh cắt cũ nếu tên tệp đã đổi (ví dụ dữ liệu từ trước khi đổi cách đặt khóa)
            String previous = MediaStorageService.keyOf(StorageBucket.CROPPED, mark.getCropLink());
            if (previous != null && !previous.equals(key)) {
                storage.delete(StorageBucket.CROPPED, previous);
            }
            return link;
        } catch (Exception cause) {
            log.warn("Không cắt được vùng đánh dấu {} của ảnh {}: {}",
                    mark.getId(), image.getId(), cause.getMessage());
            return null;
        }
    }

    /** Xoá ảnh cắt của một vùng đánh dấu. */
    public void deleteCrop(Mark mark) {
        if (mark == null) {
            return;
        }
        String key = MediaStorageService.keyOf(StorageBucket.CROPPED, mark.getCropLink());
        if (key == null && mark.getId() != null) {
            key = cropKey(mark);
        }
        if (key != null) {
            storage.delete(StorageBucket.CROPPED, key);
        }
    }

    /** Đọc ảnh gốc: từ kho R2 nếu là ảnh do ứng dụng tải lên, ngược lại tải qua HTTP. */
    private byte[] loadOriginal(String link) throws Exception {
        if (link == null || link.isBlank()) {
            return null;
        }
        String key = MediaStorageService.keyOf(StorageBucket.ORIGIN, link);
        if (key != null) {
            return storage.download(StorageBucket.ORIGIN, key);
        }
        String url = link;
        if (url.startsWith("/")) {
            return null; // đường dẫn nội bộ khác: không tự tải được
        }
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            return null;
        }
        HttpURLConnection connection = (HttpURLConnection) URI.create(url).toURL().openConnection();
        connection.setConnectTimeout(10_000);
        connection.setReadTimeout(20_000);
        connection.setRequestProperty("User-Agent", "trachunom/1.0");
        try (InputStream input = connection.getInputStream()) {
            return input.readAllBytes();
        } finally {
            connection.disconnect();
        }
    }
}
