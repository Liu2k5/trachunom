package com.liu.trachunom.dto;

import java.util.List;

/**
 * Một mắt trong cây cấu tạo của chữ, dùng để vẽ sơ đồ cấu tạo ở frontend.
 *
 * @param id                  id cấu tạo
 * @param character           chữ của mắt này
 * @param operator            ký tự bao của mắt này (nếu có)
 * @param classification      phân loại của bộ so với mắt cha: semantic / phonetic / other
 * @param gridTemplateColumns mẫu CSS grid cho hàng các bộ con (tỉ lệ theo số lá)
 * @param children            các bộ con, theo thứ tự vị trí
 */
public record StructureNodeDto(
        Long id,
        String character,
        String operator,
        String classification,
        String gridTemplateColumns,
        List<StructureNodeDto> children
) {
}
