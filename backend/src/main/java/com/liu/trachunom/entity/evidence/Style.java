package com.liu.trachunom.entity.evidence;

/** Kiểu chữ của một hình chữ (glyph). Thứ tự khai báo cũng là thứ tự hiển thị. */
public enum Style {
    GIAP_COT("Giáp cốt"),
    TRIEN("Triện"),
    LE("Lệ"),
    KHAI("Khải"),
    HANH("Hành"),
    THAO("Thảo");

    private final String label;

    Style(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
