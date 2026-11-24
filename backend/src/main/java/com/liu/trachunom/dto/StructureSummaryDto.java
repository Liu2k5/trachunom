package com.liu.trachunom.dto;

/**
 * Tóm tắt cấu tạo của một chữ dùng cho API tra cứu (chỉ đọc).
 *
 * @param id         id cấu tạo
 * @param character  chữ của cấu tạo
 * @param ids        xâu IDS (nếu suy ra được)
 * @param operator   ký tự bao, ví dụ ⿰
 * @param parts      các bộ trực tiếp, theo thứ tự vị trí
 */
public record StructureSummaryDto(
        Long id,
        String character,
        String ids,
        String operator,
        java.util.List<String> parts
) {
}
