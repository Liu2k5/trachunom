package com.liu.trachunom.dto;

/**
 * Một vùng đánh dấu (mark) trên ảnh dẫn chứng của thực thể: ảnh gốc, vị trí
 * cắt và thông tin nguồn tư liệu để hiển thị ở trang chi tiết.
 */
public record ImageEvidenceDto(
        Long imageId,
        String link,
        String sourceNameQngu,
        String sourceNameHnom,
        Integer page,
        Integer x,
        Integer y,
        Integer width,
        Integer height
) {
}
