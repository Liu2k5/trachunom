package com.liu.trachunom.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Một chữ có sẵn trong cơ sở dữ liệu khớp với xâu mô tả cấu tạo (IDS) mà người dùng đang soạn,
 * dùng để hiển thị thay thế hình chữ đã được định nghĩa sẵn.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompositionMatchDto {
    private Long structureId;
    private String character;
    private Integer unicode;
    /** Mục từ chứa chữ này (nếu có), để client mở thẳng trang chi tiết. */
    private Long entityId;
    /** Xâu IDS của chữ này, để client biết khớp chính xác hay chỉ khớp một phần. */
    private String ids;
    /** true khi ids khớp chính xác với chuỗi người dùng nhập. */
    private boolean exact;
}
