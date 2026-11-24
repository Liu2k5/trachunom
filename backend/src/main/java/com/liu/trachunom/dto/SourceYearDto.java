package com.liu.trachunom.dto;

/**
 * Khoảng thời gian xuất hiện của một thực thể theo một nguồn tư liệu.
 *
 * @param id       mã nguồn
 * @param nameQngu tên nguồn bằng quốc ngữ
 * @param nameHnom tên nguồn bằng chữ Hán Nôm
 * @param startYear năm bắt đầu (null nếu không rõ)
 * @param endYear   năm kết thúc (null nếu không rõ)
 */
public record SourceYearDto(Long id, String nameQngu, String nameHnom, Integer startYear, Integer endYear) {
}
