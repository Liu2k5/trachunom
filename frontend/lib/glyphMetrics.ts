export type GlyphDictionary = {
    glyph: string,
    structureType: string,
    index: number,
    substitute: string,
    scaleX: number,
    scaleY: number,
    rightMove: number,
    bottomMove: number,
    blankStartX: number,
    blankStartY: number,
    blankEndX: number,
    blankEndY: number,
};

/**
 * Bảng điều chỉnh, mỗi dòng là một bộ: chữ (`glyph`), ký tự bao (`structureType`),
 * vị trí trong cấu tạo (`index`, -1 = mọi vị trí), chữ thay thế (`substitute`),
 * hệ số giãn (`scaleX`, `scaleY`), dịch (`rightMove`, `bottomMove`) và vùng cắt
 * (`blankStartX`, `blankStartY`, `blankEndX`, `blankEndY`).
 */
export const ADJUSTMENTS: GlyphDictionary[] = [
    // ⿰⿲⿱⿳⿸⿺⿹⿽⿵⿷⿶⿼⿴⿻
    // Font mặc định của mỗi hệ điều hành vẽ bộ thủ ở vị trí khác nhau trong ô vuông,
    // nên các chữ ghép cần chỉnh lại để không bị lệch (ví dụ 礼 thay cho 礻).
    { glyph: '亻', structureType: '⿰', index: 0, substitute: '似', scaleX: 2.5, scaleY: 1, rightMove: 0.35, bottomMove: 0, blankStartX: 0.65, blankStartY: 0.05, blankEndX: 1.1, blankEndY: 1.1 },
    { glyph: '扌', structureType: '⿰', index: 0, substitute: '扣', scaleX: 2.5, scaleY: 1, rightMove: 0.33, bottomMove: 0, blankStartX: 0.75, blankStartY: 0, blankEndX: 1.1, blankEndY: 1.1 },
    { glyph: '礻', structureType: '⿰', index: 0, substitute: '礼', scaleX: 2.5,scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.75, blankEndY: 1.1 },
    { glyph: '衤', structureType: '⿰', index: 0, substitute: '补', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.75, blankStartY: 0, blankEndX: 1.1, blankEndY: 1 },
    { glyph: '氵', structureType: '⿰', index: 0, substitute: '泪', scaleX:   2, scaleY: 1, rightMove:  0.3, bottomMove: 0, blankStartX: 0.67, blankStartY: 0, blankEndX: 1, blankEndY: 1 },
    { glyph: '飠', structureType: '⿰', index: 0, substitute: '飴', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.1, blankEndY: 1 },
    { glyph: '貝', structureType: '⿰', index: 0, substitute: '財', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.1, blankEndY: 1 },
    { glyph: '釒', structureType: '⿰', index: 0, substitute: '鉑', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.1, blankEndY: 1 },
    { glyph: '糹', structureType: '⿰', index: 0, substitute: '絲', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.1, blankEndY: 1 },
    { glyph: '木', structureType: '⿰', index: 0, substitute: '相', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.1, blankEndY: 1 },
    { glyph: '火', structureType: '⿰', index: 0, substitute: '炬', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.67, blankStartY: 0, blankEndX: 1.1, blankEndY: 1 },

    { glyph: '彳', structureType: '⿰', index: 0, substitute:   '', scaleX:   2, scaleY: 1, rightMove:    0, bottomMove: 0, blankStartX:   0, blankStartY: 0, blankEndX:    0, blankEndY: 0 },
    { glyph: '女', structureType: '⿰', index: 0, substitute: '如', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX:0.75, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '米', structureType: '⿰', index: 0, substitute: '粑', scaleX: 2.5, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX:0.68, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '口', structureType: '⿰', index: 0, substitute: '卟', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX:  1.5, blankEndY: 1.1 },
    { glyph: '日', structureType: '⿰', index: 0, substitute: '时', scaleX: 2.5, scaleY: 1, rightMove:  0.3, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX:  1.5, blankEndY: 1.1 },
    { glyph: '月', structureType: '⿰', index: 0, substitute: '肥', scaleX:   2, scaleY: 1, rightMove:  0.3, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX:  1.5, blankEndY: 1.1 },
    { glyph: '犭', structureType: '⿰', index: 0, substitute: '犯', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '半', structureType: '⿰', index: 0, substitute: '判', scaleX: 1.5, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX:0.85, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '阝', structureType: '⿰', index: 0, substitute: '阳', scaleX:   2, scaleY: 1, rightMove: 0.35, bottomMove: 0, blankStartX: 0.8, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '忄', structureType: '⿰', index: 0, substitute: '怕', scaleX:   2, scaleY: 1, rightMove: 0.35, bottomMove: 0, blankStartX:0.75, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '土', structureType: '⿰', index: 0, substitute: '圠', scaleX:   2, scaleY: 1, rightMove:  0.2, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '魚', structureType: '⿰', index: 0, substitute: '鮊', scaleX:   2, scaleY: 1, rightMove:  0.2, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '手', structureType: '⿰', index: 0, substitute: '拜', scaleX: 2.5, scaleY: 1, rightMove:  0.3, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },
    { glyph: '重', structureType: '⿰', index: 0, substitute: '濌', scaleX:   2, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.7, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },

    
    { glyph: '𡿨', structureType: '⿰', index: 1, substitute: '', scaleX: 1, scaleY: 0.5, rightMove: 0, bottomMove: 0, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },

    { glyph: '心', structureType: '⿱⿳', index: 1, substitute: '思', scaleX: 1, scaleY: 2.5, rightMove: 0, bottomMove: -0.25, blankStartX: 0, blankStartY: 0, blankEndX: 1, blankEndY: 0.3 },
    { glyph: '心', structureType: '⿳', index: 2, substitute: '思', scaleX: 1, scaleY: 2.5, rightMove: 0, bottomMove: -0.25, blankStartX: 0, blankStartY: 0, blankEndX: 1, blankEndY: 0.3 },


    { glyph: '一', structureType: '⿱⿳', index: -1, substitute: '', scaleX: 1, scaleY:   3, rightMove: 0, bottomMove: 0, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    // { glyph: '二', structureType: '⿱⿳', index: -1, substitute: '', scaleX: 1, scaleY:   3, rightMove: 0, bottomMove: 0, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '宀', structureType: '⿱⿳', index: -1, substitute: '', scaleX: 1, scaleY:   3, rightMove: 0, bottomMove: 0.25, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '冖', structureType: '⿱⿳', index: -1, substitute: '', scaleX: 1, scaleY:   3, rightMove: 0, bottomMove: 0.25, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '爫', structureType: '⿱⿳', index: -1, substitute: '', scaleX: 1, scaleY:   3, rightMove: 0, bottomMove: 0.25, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '罒', structureType: '⿱⿳', index: -1, substitute: '', scaleX: 1, scaleY: 3, rightMove: 0, bottomMove: 0.25, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '⺮', structureType: '⿱⿳', index: -1, substitute: '節', scaleX: 1, scaleY: 4, rightMove: 0, bottomMove: 0.25, blankStartX: 0, blankStartY: 0.54, blankEndX: 1, blankEndY: 1 },
    { glyph: '艹', structureType: '⿱⿳', index: -1, substitute: '', scaleX: 1, scaleY: 3, rightMove: 0, bottomMove: 0.25, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '䒑', structureType: '⿱⿳', index: -1, substitute: '', scaleX: 1, scaleY: 3, rightMove: 0, bottomMove: 0.1, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '八', structureType: '⿱⿳', index: -1, substitute: 'ハ', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '丷', structureType: '⿰⿲⿱⿳⿸⿺⿹⿽⿵⿷⿶⿼⿴⿻', index: -1, substitute: '', scaleX: 1, scaleY: 3.3, rightMove: 0, bottomMove: 0.1, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '乊', structureType: '⿰⿲⿱⿳⿸⿺⿹⿽⿵⿷⿶⿼⿴⿻', index: -1, substitute: '', scaleX: 1, scaleY: 3, rightMove: 0, bottomMove: 0.2, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },

    { glyph: '日', structureType: '⿱', index:-1, substitute: '旦', scaleX: 1, scaleY:1.5, rightMove: 0, bottomMove: 0.2, blankStartX: 0, blankStartY: 0, blankEndX: 1, blankEndY: 0.25 },
    { glyph: '⻗', structureType: '⿱', index: 0, substitute: '雲', scaleX: 1, scaleY: 2, rightMove: 0, bottomMove: 0.2, blankStartX: 0, blankStartY: 0.72, blankEndX: 1, blankEndY: 1.1 },
    { glyph: '小', structureType: '⿱', index: 0, substitute: '尖', scaleX: 1, scaleY: 1.75, rightMove: 0, bottomMove: 0.2, blankStartX: 0, blankStartY: 0.6, blankEndX: 1, blankEndY: 1 },
    { glyph: '髟', structureType: '⿱', index: 0, substitute: '鬚', scaleX: 1, scaleY: 2, rightMove: 0, bottomMove: 0.2, blankStartX: 0, blankStartY: 0.62, blankEndX: 1, blankEndY: 1 },

    { glyph: '彳', structureType: '⿲', index: 0, substitute:   '', scaleX: 1.5, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '米', structureType: '⿲', index: 1, substitute: '粑', scaleX: 2.5, scaleY: 1, rightMove: 0.25, bottomMove: 0, blankStartX: 0.68, blankStartY: 0, blankEndX: 1.25, blankEndY: 1.1 },

    // { glyph: '乚', structureType: '⿺', index: 0, substitute: '礼', scaleX: 2, scaleY: 1, rightMove: -0.25, bottomMove: 0, blankStartX: 0, blankStartY: 0, blankEndX: 0.25, blankEndY: 1 },
    { glyph: '巴', structureType: '⿺', index: 0, substitute: '𠀧', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.5, blankStartY: 0, blankEndX: 1, blankEndY: 0.75 },
    { glyph: '辶', structureType: '⿺', index: 0, substitute:   '', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0, blankStartY: 0, blankEndX: 0, blankEndY: 0 },
    { glyph: '囗', structureType: '⿴', index: 0, substitute:   '', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.1, blankStartY: 0.1, blankEndX:  0.9, blankEndY: 0.9 },
    { glyph: '门', structureType: '⿵', index: 0, substitute:   '', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.1, blankStartY: 0.3, blankEndX:  0.9, blankEndY: 1 },
    { glyph: '門', structureType: '⿵', index: 0, substitute:   '', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.1, blankStartY: 0.3, blankEndX:  0.9, blankEndY: 1 },
    { glyph: '冂', structureType: '⿵', index: 0, substitute:   '', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.1, blankStartY: 0.2, blankEndX:  0.9, blankEndY: 1 },
    { glyph: '凵', structureType: '⿶', index: 0, substitute:   '', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.1, blankStartY:   0, blankEndX:  0.9, blankEndY: 0.8 },
    { glyph: '匚', structureType: '⿷', index: 0, substitute:   '', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.2, blankStartY: 0.1, blankEndX:    1, blankEndY: 0.9 },
    { glyph: '匸', structureType: '⿷', index: 0, substitute:   '', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.2, blankStartY: 0.1, blankEndX:    1, blankEndY: 0.9 },
    { glyph: '气', structureType: '⿹', index: 0, substitute: '氤', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX:0.13, blankStartY: 0.38, blankEndX:0.71, blankEndY: 1 },
    { glyph: '虍', structureType: '⿸', index: 0, substitute: '虎', scaleX: 1, scaleY: 1, rightMove: 0, bottomMove: 0, blankStartX: 0.2, blankStartY: 0.55, blankEndX:   1, blankEndY: 1 },
    
    { glyph: '𠃌', structureType: '', index: -1, substitute: '司', scaleX:   1, scaleY:   1, rightMove:   0, bottomMove:    0, blankStartX: 0.0, blankStartY: 0.2, blankEndX: 0.8, blankEndY:  0.85 },
    { glyph: '𠃑', structureType: '', index: -1, substitute: 'ㄣ', scaleX:   1, scaleY: 1.5, rightMove:   0, bottomMove:  0.2, blankStartX: 0.0, blankStartY:   0, blankEndX:   0, blankEndY:     0 },
    { glyph: '𠄌', structureType: '', index: -1, substitute: '讠', scaleX:   4, scaleY:   2, rightMove: 0.2, bottomMove: -0.2, blankStartX: 0.0, blankStartY:   0, blankEndX:   1, blankEndY:  0.25 },
    { glyph: '丿', structureType: '', index: -1, substitute: 'ノ', scaleX: 1.5, scaleY:   1, rightMove:   0, bottomMove:    0, blankStartX: 0.0, blankStartY:   0, blankEndX:   0, blankEndY:     0 },
    // { glyph: '丶', structureType: '', index: -1, substitute:   '', scaleX:   1, scaleY:   2, rightMove:   0, bottomMove:    0, blankStartX: 0.0, blankStartY:   0, blankEndX:   0, blankEndY:     0 },
    { glyph: '𠃊', structureType: '', index: -1, substitute: '亡', scaleX:   2, scaleY:   2, rightMove: 0.2, bottomMove: -0.2, blankStartX: 0.0, blankStartY:   0, blankEndX:   1, blankEndY:   0.2 },

    { glyph: '𠂎', structureType: '', index: -1, substitute: '卯', scaleX:   2, scaleY:   1, rightMove: 0.2, bottomMove:    0, blankStartX: 0.7, blankStartY:   0, blankEndX:   1, blankEndY:   1.1 },
    { glyph: '𧘇', structureType: '', index: -1, substitute: '衣', scaleX:   1, scaleY:   1, rightMove:   0, bottomMove: -0.1, blankStartX:   0, blankStartY:   0, blankEndX:   1, blankEndY:  0.25 },
    { glyph: '𠂤', structureType: '', index: -1, substitute: '阜', scaleX:   1, scaleY: 1.5, rightMove:   0, bottomMove:  0.2, blankStartX:   0, blankStartY:0.85, blankEndX:   1, blankEndY:   1.2 },
    { glyph: '𠂉', structureType: '', index: -1, substitute: '乞', scaleX:   1, scaleY:   2, rightMove:   0, bottomMove:  0.3, blankStartX: 0.15, blankStartY:0.63, blankEndX:   1, blankEndY:   1.1 },



];

