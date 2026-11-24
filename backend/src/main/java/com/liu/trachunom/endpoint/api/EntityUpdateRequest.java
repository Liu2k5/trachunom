package com.liu.trachunom.endpoint.api;

/** Dữ liệu cập nhật cho một thực thể; trường nào null thì giữ nguyên. */
public record EntityUpdateRequest(
        String description,
        Boolean compound,
        Boolean attested,
        Boolean standardised
) {
}
