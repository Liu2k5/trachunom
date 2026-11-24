package com.liu.trachunom.dto;

/**
 * Thông tin tối thiểu của một chữ để client vẽ lại hình chữ từ cấu tạo.
 *
 * @param unicode   mã Unicode của chữ
 * @param character chữ tương ứng
 * @param ids       xâu mô tả tự hình (IDS) nếu có
 */
public record CharacterLookupDto(Integer unicode, String character, String ids) {
}
