package com.liu.trachunom.dto;

/**
 * Một vùng đánh dấu chữ trên ảnh gốc, dùng cho trang xem ảnh {@code /media}.
 */
public record MediaMarkDto(
        Long id,
        Long entityId,
        String entityString,
        Integer x,
        Integer y,
        Integer width,
        Integer height,
        /** Đường dẫn ảnh nhỏ đã cắt của vùng này (có thể null nếu chưa cắt). */
        String cropLink
) {
}
