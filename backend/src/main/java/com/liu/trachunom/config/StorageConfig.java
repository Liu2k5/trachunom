package com.liu.trachunom.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

import java.net.URI;

/**
 * Kết nối tới Cloudflare R2 qua API tương thích S3.
 * <p>
 * Thông tin đăng nhập nằm trong {@code application-private.properties}
 * ({@code s3.access-key}, {@code s3.secret-key}, {@code s3.endpoint}).
 */
@Configuration
public class StorageConfig {

    @Bean
    public S3Client s3Client(
            @Value("${s3.access-key:}") String accessKey,
            @Value("${s3.secret-key:}") String secretKey,
            @Value("${s3.endpoint:}") String endpoint,
            @Value("${s3.region:auto}") String region) {
        var builder = S3Client.builder()
                .region(Region.of(region == null || region.isBlank() ? "auto" : region.trim()));
        if (endpoint != null && !endpoint.isBlank()) {
            builder.endpointOverride(URI.create(endpoint.trim()));
        }
        if (accessKey != null && !accessKey.isBlank() && secretKey != null && !secretKey.isBlank()) {
            builder.credentialsProvider(StaticCredentialsProvider.create(
                    AwsBasicCredentials.create(accessKey.trim(), secretKey.trim())));
        }
        return builder.build();
    }
}
