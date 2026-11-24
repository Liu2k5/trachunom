package com.liu.trachunom.endpoint.api;

/** Dữ liệu cập nhật cho một chữ; trường nào null thì giữ nguyên. */
public record CharacterUpdateRequest(
        String ids,
        Integer additionalStrokeNumber,
        Integer totalStrokeNumber
) {
}
