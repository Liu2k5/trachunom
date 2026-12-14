package com.liu.trachunom.entity.evidence;

import com.liu.trachunom.entity.entity.EntityX;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Mark {
    /**
     * Khóa riêng của vùng đánh dấu: cùng một chữ có thể xuất hiện ở nhiều vị
     * trí trên cùng một ảnh nên (ảnh, thực thể) không còn là duy nhất.
     */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "image_id")
    private Image image;

    @ManyToOne
    @JoinColumn(name = "entity_id")
    private EntityX entity;

    private Integer x;
    private Integer y;
    private Integer width;
    private Integer height;

    /** Đường dẫn ảnh nhỏ đã cắt từ ảnh gốc theo đúng vùng đánh dấu này. */
    private String cropLink;

}
