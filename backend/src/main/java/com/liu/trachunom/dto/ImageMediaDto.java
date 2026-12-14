package com.liu.trachunom.dto;

import java.util.List;

/**
 * Thông tin một ảnh trang tư liệu kèm các vùng đánh dấu, dùng cho trang
 * xem ảnh gốc {@code /media}.
 */
public record ImageMediaDto(
        Long id,
        String link,
        Long sourceId,
        String sourceNameQngu,
        String sourceNameHnom,
        String authorQngu,
        String writerQngu,
        String fullNameQngu,
        Integer page,
        List<MediaMarkDto> marks
) {
}
