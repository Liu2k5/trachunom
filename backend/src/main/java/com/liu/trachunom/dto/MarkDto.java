package com.liu.trachunom.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MarkDto {
    /** Khóa của vùng đánh dấu (null khi thêm mới). */
    private Long id;
    private Long imageId;
    private Long entityId;

    private Integer x;
    private Integer y;
    private Integer width;
    private Integer height;

    /** Ảnh nhỏ đã cắt theo vùng đánh dấu. */
    private String cropLink;

    private ImageDto image;
    private String entityString;

}
