package com.liu.trachunom.service.media;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Đọc/ghi ảnh dẫn chứng trên hai kho R2 (xem {@link StorageBucket}).
 * <p>
 * Địa chỉ trả về cho phía trình duyệt là đường dẫn tương đối
 * {@code /api/media/files/{kho}/{khóa}} – backend tự tải đối tượng từ R2 rồi
 * chuyển tiếp, nên kho không cần mở công khai.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MediaStorageService {

    /** Tiền tố đường dẫn tải ảnh do ứng dụng trả về. */
    public static final String MEDIA_PATH_PREFIX = "/api/media/files/";

    private final S3Client s3Client;
    private final GrayscalePngImageService imageNormalizer;

    /**
     * Tải một đối tượng lên kho, trả về đường dẫn dùng được trong {@code <img src>}.
     * Mọi ảnh đều được chuẩn hoá thành PNG thang màu xám trước khi lưu.
     */
    public String upload(StorageBucket bucket, String key, byte[] data, String contentType) {
        byte[] normalized = imageNormalizer.normalize(data);
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket.getBucketName())
                .key(key)
                .contentType("image/png")
                .build();
        s3Client.putObject(request, RequestBody.fromBytes(normalized));
        return urlFor(bucket, key);
    }

    /** Đường dẫn tương đối của một đối tượng trong kho. */
    public String urlFor(StorageBucket bucket, String key) {
        return MEDIA_PATH_PREFIX + bucket.getSlug() + "/" + encodeKey(key);
    }

    /** Đọc nội dung một đối tượng; trả {@code null} nếu không có. */
    public byte[] download(StorageBucket bucket, String key) {
        try {
            ResponseBytes<GetObjectResponse> object = s3Client.getObjectAsBytes(GetObjectRequest.builder()
                    .bucket(bucket.getBucketName())
                    .key(key)
                    .build());
            return object.asByteArray();
        } catch (NoSuchKeyException missing) {
            return null;
        } catch (S3Exception cause) {
            if (cause.statusCode() == HttpStatus.NOT_FOUND.value()) {
                return null;
            }
            log.warn("Không đọc được {} trong kho {}: {}", key, bucket.getBucketName(), cause.getMessage());
            return null;
        }
    }

    /** Kiểu nội dung đã lưu của một đối tượng (null nếu không có). */
    public String contentTypeOf(StorageBucket bucket, String key) {
        try {
            return s3Client.headObject(builder -> builder.bucket(bucket.getBucketName()).key(key))
                    .contentType();
        } catch (S3Exception cause) {
            return null;
        }
    }

    /** Xoá một đối tượng (bỏ qua nếu không tồn tại). */
    public void delete(StorageBucket bucket, String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        try {
            s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(bucket.getBucketName())
                    .key(key)
                    .build());
        } catch (S3Exception cause) {
            log.warn("Không xoá được {} trong kho {}: {}", key, bucket.getBucketName(), cause.getMessage());
        }
    }

    /**
     * Lấy khóa của đối tượng từ một đường dẫn do ứng dụng tạo ra
     * ({@code /api/media/files/origin/pages/1-2}). Trả {@code null} nếu đường dẫn
     * không thuộc kho đã cho (ví dụ ảnh cũ trỏ thẳng ra ngoài Internet).
     */
    public static String keyOf(StorageBucket bucket, String link) {
        if (link == null || !link.startsWith(MEDIA_PATH_PREFIX + bucket.getSlug() + "/")) {
            return null;
        }
        String key = link.substring((MEDIA_PATH_PREFIX + bucket.getSlug() + "/").length());
        return key.isBlank() ? null : decodeKey(key);
    }

    /** Bắt buộc phải có cấu hình kho, nếu thiếu thì báo lỗi rõ ràng. */
    public void requireConfigured() {
        if (s3Client == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Chưa cấu hình kho ảnh (s3.access-key / s3.secret-key / s3.endpoint)");
        }
    }

    /**
     * Chuẩn hoá khóa lấy từ phần còn lại của đường dẫn ({@code {*key}}): bỏ dấu
     * {@code /} ở đầu và giải mã các đoạn đã được mã hoá.
     */
    public static String keyFromPath(String rawPath) {
        if (rawPath == null) {
            return null;
        }
        String key = rawPath.startsWith("/") ? rawPath.substring(1) : rawPath;
        return key.isBlank() ? null : decodeKey(key);
    }

    private static String encodeKey(String key) {
        return java.util.Arrays.stream(key.split("/"))
                .map(segment -> URLEncoder.encode(segment, StandardCharsets.UTF_8).replace("+", "%20"))
                .reduce((left, right) -> left + "/" + right)
                .orElse("");
    }

    private static String decodeKey(String key) {
        return java.util.Arrays.stream(key.split("/"))
                .map(segment -> java.net.URLDecoder.decode(segment, StandardCharsets.UTF_8))
                .reduce((left, right) -> left + "/" + right)
                .orElse("");
    }
}
