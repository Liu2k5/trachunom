export type {StructureMetricsRow};
export {STRUCTURE_METRICS, findStructureMetrics};

/**
 * Kích thước cấu tạo của một chữ, quản lý ở frontend (không còn lưu trong CSDL).
 * Khóa là chính chữ đó; các trường còn lại giữ nguyên ý nghĩa cũ:
 * width / height là kích thước ô ngoài, innerWidth / innerHeight là ô trong
 * của cấu tạo bao (dùng cho ⿸ ⿺ ⿹ ⿽ ⿵ ⿷ ⿶ ⿼ ⿴).
 */
type StructureMetricsRow = {
    /** Khóa: một chữ (mỗi dòng một kí tự). */
    character: string;
    width?: number;
    height?: number;
    innerWidth?: number;
    innerHeight?: number;
    note?: string;
};

const STRUCTURE_METRICS: StructureMetricsRow[] = [
    {character: '⺇', innerWidth: 0.6, innerHeight: 0.5},
    {character: '⻗', height: 1},
    {character: '、', width: 0.5},
    {character: '㝵', width: 1.5},
    {character: '一', height: 0.1},
    {character: '丶', width: 0.3, height: 0.3},
    {character: '乚', innerWidth: 0.85, innerHeight: 0.8},
    {character: '亇', width: 0.5},
    {character: '一', height: 0.5},
    {character: '二', height: 0.5},
    {character: '亻', width: 0.75},
    // {character: '俞', width: 2, height: 2},
    {character: '冖', height: 0.33},
    {character: '犭', width: 0.67},
    {character: '冘', innerWidth: 0.7, innerHeight: 0.7},
    {character: '口', width: 0.67, height: 0.67},
    // {character: '可', width: 1, height: 1},
    // {character: '垚', width: 2, height: 2},
    // {character: '女', width: 0.75, height: 0.75, innerWidth: 0.6, innerHeight: 0.6},
    {character: '宀', height: 0.33},
    {character: '巴', innerWidth: 0.5, innerHeight: 0.8},
    // {character: '扌', width: 0.67},
    {character: '日', width: 0.67},
    {character: '气', innerWidth: 0.75, innerHeight: 0.6},
    {character: '氵', width: 0.5},
    // {character: '监', width: 2, height: 2},
    // {character: '監', width: 2, height: 2},
    {character: '礻', width: 0.5},
    {character: '糹', width: 0.67},
    {character: '罒', width: 2, height: 0.67},
    {character: '⺮', height: 0.5},
    {character: '艹', height: 0.5},
    {character: '䒑', height: 0.5},
    {character: '丷', height: 0.3},
    {character: '爫', height: 0.5},
    {character: '乊', height: 0.5},
    {character: '𠂉', height: 0.5},

    // {character: '衤', width: 0.75},
    {character: '辶', innerWidth: 0.7, innerHeight: 0.9},
    {character: '釒', width: 0.67},
    {character: '雨', height: 1},
    {character: '𡿨', width: 0.5},
    {character: '虍', innerWidth: 0.8, innerHeight: 0.45},
    {character: '𠃌', innerWidth: 0.8, innerHeight: 0.8},
    {character: '厂', innerWidth: 0.8, innerHeight: 0.8},
    {character: '广', innerWidth: 0.8, innerHeight: 0.8},
    {character: '文', height: 0.5},
    {character: '土', height: 0.5},
    {character: '髟', height:0.67},

    // {character: '欠', width: 0.67},
    // {character: '刀', width: 0.67},
    // {character: '力', width: 0.67},
    // {character: '刂', width: 0.67},

    // {character: '糹', width: 0.75},
    // {character: '木', width: 0.75, height: 0.75},
    // {character: '山', width: 0.75, height: 0.75},

];

const metricsByCharacter = new Map<string, StructureMetricsRow>();
STRUCTURE_METRICS.forEach(row => metricsByCharacter.set(row.character, row));

/** Lấy kích thước cấu tạo của một chữ (không có trong bảng thì trả undefined). */
function findStructureMetrics(character: string | null | undefined): StructureMetricsRow | undefined {
    if (!character) {
        return undefined;
    }
    return metricsByCharacter.get(character);
}
