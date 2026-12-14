package com.liu.trachunom.service.media;

import java.util.Arrays;

/**
 * Hai kho chứa ảnh dẫn chứng trên Cloudflare R2.
 * <ul>
 *   <li>{@link #ORIGIN} – ảnh chụp nguyên trang tư liệu do người quản trị tải lên;</li>
 *   <li>{@link #CROPPED} – ảnh nhỏ cắt ra từ ảnh gốc theo vùng đánh dấu của từng chữ.</li>
 * </ul>
 * Tên kho được khai báo ở đây để không phải rải chuỗi "trachunom-origin" /
 * "trachunom-cropped" khắp mã nguồn.
 */
public enum StorageBucket {

    ORIGIN("trachunom-origin", "origin"),
    CROPPED("trachunom-cropped", "cropped");

    private final String bucketName;
    /** Tên ngắn dùng trong đường dẫn của ứng dụng (`/api/media/files/origin/...`). */
    private final String slug;

    StorageBucket(String bucketName, String slug) {
        this.bucketName = bucketName;
        this.slug = slug;
    }

    public String getBucketName() {
        return bucketName;
    }

    public String getSlug() {
        return slug;
    }

    /** Kho tương ứng với tên ngắn trong đường dẫn (không phân biệt hoa thường). */
    public static StorageBucket fromSlug(String slug) {
        if (slug == null) {
            return null;
        }
        return Arrays.stream(values())
                .filter(bucket -> bucket.slug.equalsIgnoreCase(slug.trim()))
                .findFirst()
                .orElse(null);
    }
}
