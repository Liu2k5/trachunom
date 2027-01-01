export type {LeafPosition, IdsComponentForm};
export {IDS_COMPONENT_FORMS};

/**
 * Vị trí của một bộ trong cấu tạo:
 * - left: bộ 1 của ⿰, bộ 1 của ⿲
 * - right: bộ 2 của ⿰, bộ 3 của ⿲
 * - top: bộ 1 của ⿱, bộ 1 của ⿳
 * - bottom: bộ 2 của ⿱, bộ 3 của ⿳
 */
type LeafPosition = 'left' | 'right' | 'top' | 'bottom';

/** Một dòng trong bảng: chữ gốc -> dạng bộ phận khi nằm ở vị trí tương ứng. */
type IdsComponentForm = {
    /** Chữ như xuất hiện trong xâu IDS. */
    character: string;
    /** Vị trí trong cấu tạo mà dạng bộ phận này áp dụng. */
    position: LeafPosition;
    /** Dạng bộ phận dùng để hiển thị. */
    form: string;
    /** Ghi chú (không bắt buộc). */
    note?: string;
};

/**
 * Bảng chuẩn hoá bộ phận cho IDS.
 * <p>
 * Thêm dòng mới vào đây là đủ — `normalizeIdsComponents` sẽ tự dùng.
 * Ví dụ 雨 ở vị trí trên cùng phải là ⻗, 金 ở vị trí trái cùng phải là 釒.
 * Có thể chuyển bảng này sang cơ sở dữ liệu sau nếu cần sửa mà không build lại.
 */
const IDS_COMPONENT_FORMS: IdsComponentForm[] = [
    // ---- Bên trái (⿰ bộ 1, ⿲ bộ 1) ----
    // {character: '人', position: 'left', form: '亻', note: 'nhân đứng'},
    // {character: '手', position: 'left', form: '扌', note: 'thủ đứng'},
    // {character: '水', position: 'left', form: '氵', note: 'thuỷ đứng'},
    // {character: '心', position: 'left', form: '忄', note: 'tâm đứng'},
    // {character: '犬', position: 'left', form: '犭', note: 'khuyển đứng'},
    {character: '示', position: 'left', form: '礻', note: 'thị đứng'},
    // {character: '衣', position: 'left', form: '衤', note: 'y đứng'},
    {character: '金', position: 'left', form: '釒', note: 'kim đứng'},
    {character: '言', position: 'left', form: '訁', note: 'ngôn đứng'},
    {character: '食', position: 'left', form: '飠', note: 'thực đứng'},
    {character: '糸', position: 'left', form: '糹', note: 'mịch đứng'},
    // {character: '阜', position: 'left', form: '阝', note: 'phụ bên trái'},

    // ---- Bên phải (⿰ bộ 2, ⿲ bộ 3) ----
    // {character: '刀', position: 'right', form: '刂', note: 'đao bên phải'},
    // {character: '邑', position: 'right', form: '阝', note: 'ấp bên phải'},

    // ---- Phía trên (⿱ bộ 1, ⿳ bộ 1) ----
    {character: '雨', position: 'top', form: '⻗', note: 'vũ ở trên'},
    {character: '竹', position: 'top', form: '⺮', note: 'trúc ở trên'},
    // {character: '艸', position: 'top', form: '艹', note: 'thảo ở trên'},
    // {character: '爪', position: 'top', form: '爫', note: 'trảo ở trên'},
    // {character: '网', position: 'top', form: '罒', note: 'võng ở trên'},

    // ---- Phía dưới (⿱ bộ 2, ⿳ bộ 3) ----
    // {character: '火', position: 'bottom', form: '灬', note: 'hoả ở dưới'},
    // {character: '水', position: 'bottom', form: '氺', note: 'thuỷ ở dưới'},
];
