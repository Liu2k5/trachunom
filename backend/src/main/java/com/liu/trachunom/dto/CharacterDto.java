package com.liu.trachunom.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CharacterDto {
    /** Mã Unicode của chữ (khóa chính trong bảng character). */
    private Integer unicode;
    private String characterString;
    private RadicalDto radical;
    private Integer additionalStrokeNumber;
    private Integer totalStrokeNumber;

    /** Xâu mô tả tự hình (IDS), ví dụ {@code ⿰氵木}. */
    private String ids;

    public String getRadicalString() {
        try {
            return new String(Character.toChars(radical.getRadicalUnicode()));
        } catch (Exception e) {
            return "";
        }
    }

    public String getRadicalStringByUnicode() {
        try {
            return new String(Character.toChars(radical.getUnicode()));
        } catch (Exception e) {
            return "";
        }
    }

}

