package com.liu.trachunom.dto;

/**
 * Một vùng đánh dấu (mark) trên ảnh dẫn chứng của thực thể: ảnh gốc, vị trí
 * cắt và thông tin nguồn tư liệu để hiển thị ở trang chi tiết.
 */
public record ImageEvidenceDto(
        /** Khóa vùng đánh dấu (một chữ có thể có nhiều vùng trên cùng một ảnh). */
        Long markId,
        Long imageId,
        Long entityId,
        String link,
        /** Ảnh nhỏ đã cắt theo vùng đánh dấu (dùng để hiển thị ở trang chi tiết). */
        String cropLink,
        String sourceNameQngu,
        String sourceNameHnom,
        Integer page,
        Integer x,
        Integer y,
        Integer width,
        Integer height
) {
}
