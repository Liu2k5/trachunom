import type { CSSProperties } from 'react';
import { inSupportedCjkRange } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';

/**
 * Kéo giãn / cắt bớt một bộ khi ghép thành chữ, tương đương `GlyphAdjustment`
 * của bản Vaadin cũ: bộ phận bên trái (亻, 扌, 氵…) thường được font vẽ hơi lệch
 * nên phải scale và cắt bớt để khi ghép lại khớp ô vuông.
 */

type Adjustment = [
    glyph: string,
    scaleX: number,
    scaleY: number,
    rightMove: number,
    bottomMove: number,
    blankStartX: number,
    blankStartY: number,
    blankEndX: number,
    blankEndY: number,
];

/**
 * Bảng điều chỉnh: [chữ, ký tự bao, vị trí (-1 = mọi vị trí), chữ thay thế,
 * scaleX, scaleY, dịch phải, dịch xuống, cắt trái, cắt trên, cắt phải, cắt dưới].
 */
const ADJUSTMENTS: [string, string, number, string, number, number, number, number, number, number, number, number][] = [
    // ⿰⿲⿱⿳⿸⿺⿹⿽⿵⿷⿶⿼⿴⿻
    // Font mặc định của mỗi hệ điều hành vẽ bộ thủ ở vị trí khác nhau trong ô vuông,
    // nên các chữ ghép cần chỉnh lại để không bị lệch (ví dụ 礼 thay cho 礻).
    ['亻', '⿰', 0, '似', 3, 1, 0.33, 0, 0.67, 0.1, 1.1, 1.1],
    ['扌', '⿰', 0, '把', 2, 1, 0.33, 0, 0.73, 0, 1.1, 1.1],
    ['礻', '⿰', 0, '礼', 2, 1, 0.2, 0, 0.7, 0.0, 1.75, 1.1],
    ['衤', '⿰', 0, '补', 2, 1, 0.15, 0, 0.75, 0.0, 1.1, 1.0],
    ['氵', '⿰', 0, '泪', 2, 1, 0.33, 0, 0.7, 0.0, 1.0, 1.0],
    ['飠', '⿰', 0, '飴', 2, 1, 0.25, 0, 0.7, 0.0, 1.1, 1.0],
    ['貝', '⿰', 0, '財', 2, 1, 0.25, 0, 0.7, 0.0, 1.1, 1.0],
    ['釒', '⿰', 0, '鉑', 2, 1, 0.25, 0, 0.7, 0.0, 1.1, 1.0],

    ['彳', '⿰', 0, '', 2, 1, 0, 0, 0, 0, 0, 0],
    ['女', '⿰', 0, '如', 2, 1, 0.25, 0, 0.75, 0.0, 1.25, 1.1],
    ['米', '⿰', 0, '粑', 2.5, 1, 0.25, 0, 0.68, 0.0, 1.25, 1.1],
    ['口', '⿰', 0, '叫', 2, 1, 0.25, 0, 0.7, 0.0, 1.5, 1.1],
    ['日', '⿰', 0, '时', 2.75, 1, 0.30, 0, 0.7, 0.0, 1.5, 1.1],

    ['𡿨', '⿰', 1, '', 1, 0.5, 0, 0, 0, 0, 0, 0],

    ['丶', '⿱', 0, '', 1, 3, 0, 0, 0, 0, 0, 0],
    ['一', '⿱⿳', -1, '', 1, 3, 0, 0, 0, 0, 0, 0],
    ['宀', '⿱⿳', -1, '', 1, 3, 0, 0.25, 0, 0, 0, 0],
    ['冖', '⿱⿳', -1, '', 1, 3, 0, 0.25, 0, 0, 0, 0],
    ['爫', '⿱⿳', -1, '', 1, 2.5, 0.0, 0.25, 0, 0, 0, 0],
    ['罒', '⿱⿳', -1, '', 1, 2, 0, 0.25, 0, 0, 0, 0],
    ['艹', '⿱⿳', -1, '', 1, 2.5, 0, 0.25, 0, 0, 0, 0],

    ['日', '⿱', 1, '昔', 1, 1.67, 0, -0.25, 0, 0, 1, 0.3],
    ['⻗', '⿱', 0, '', 1, 2, 0, 0.25, 0, 0, 0, 0],

    ['彳', '⿲', 0, '', 1.5, 1, 0, 0, 0, 0, 0, 0],
    ['米', '⿲', 1, '粑', 2.5, 1, 0.25, 0, 0.68, 0.0, 1.25, 1.1],

    ['乚', '⿺', 0, '礼', 2, 1, -0.25, 0, 0, 0, 0.25, 1],
    ['巴', '⿺', 0, '𠀧', 1, 1, 0, 0, 0.5, 0, 1, 0.75],
    ['辶', '⿺', 0, '', 1, 1, 0, 0, 0, 0, 0, 0],
    ['囗', '⿴', 0, '', 1, 1, 0, 0, 0.1, 0.1, 0.9, 0.9],
    ['门', '⿵', 0, '', 1, 1, 0, 0, 0.1, 0.3, 0.9, 1.0],
    ['門', '⿵', 0, '', 1, 1, 0, 0, 0.1, 0.3, 0.9, 1.0],
    ['冂', '⿵', 0, '', 1, 1, 0, 0, 0.1, 0.2, 0.9, 1.0],
    ['凵', '⿶', 0, '', 1, 1, 0, 0, 0.1, 0.0, 0.9, 0.8],
    ['匚', '⿷', 0, '', 1, 1, 0, 0, 0.2, 0.1, 1.0, 0.9],
    ['匸', '⿷', 0, '', 1, 1, 0, 0, 0.2, 0.1, 1.0, 0.9],
    ['气', '⿹', 0, '氤', 1, 1, 0, 0, 0.13, 0.38, 0.71, 1.0],
    ['广', '⿸', 0, '', 1, 1, 0, 0, 0.2, 0.3, 1.0, 1.0],
    ['厂', '⿸', 0, '', 1, 1, 0, 0, 0.2, 0.2, 1.0, 1.0],
    ['尸', '⿸', 0, '', 1, 1, 0, 0, 0.2, 0.3, 1.0, 1.0],
    ['户', '⿸', 0, '', 1, 1, 0, 0, 0.2, 0.3, 1.0, 1.0],
];

const DEFAULT_ADJUSTMENT: Adjustment = ['', 1, 1, 0, 0, 0, 0, 0, 0];

/**
 * Mức phóng to mỗi bộ khi ghép thành chữ: nới rộng một chút để các bộ sát nhau hơn.
 * Hình chữ ghép từ nhiều bộ được thu nhỏ đúng bằng mức này để vẫn nằm gọn trong ô vuông.
 */
export const GLYPH_SCALE = 1.1;

/**
 * Tìm điều chỉnh cho một bộ ở vị trí tương ứng trong cấu tạo (index = -1: mọi vị trí).
 * Chỉ dùng chữ thay thế khi cả bộ và chữ thay thế đều hiển thị được với mức CJK
 * đang chọn — giống điều kiện của `findAdjustment` bản cũ.
 */
export function findAdjustment(
    character: string,
    structureType: string,
    index: number,
    level?: CjkExtLevel,
): Adjustment | undefined {
    const characterCodePoint = character.codePointAt(0) ?? 0;
    if (level != null && !inSupportedCjkRange(characterCodePoint, level)) {
        return undefined;
    }

    for (const row of ADJUSTMENTS) {
        if (row[0] !== character) {
            continue;
        }
        if (!row[1].includes(structureType)) {
            continue;
        }
        if (row[2] !== index && row[2] !== -1) {
            continue;
        }
        if (level != null && row[3] !== '') {
            const substituteCodePoint = row[3].codePointAt(0) ?? 0;
            if (!inSupportedCjkRange(substituteCodePoint, level)) {
                continue;
            }
        }
        return [row[3], row[4], row[5], row[6], row[7], row[8], row[9], row[10], row[11]];
    }
    return undefined;
}

/**
 * Vẽ một bộ đã được căn chỉnh cho vừa ô của nó.
 *
 * @param character   chữ (bộ) cần vẽ
 * @param structureType ký tự bao của cấu tạo cha (⿰, ⿱, …)
 * @param index       vị trí của bộ trong cấu tạo cha
 * @param fontSize    [tỉ lệ ngang, tỉ lệ dọc] so với cỡ chữ hiện tại
 */
export function GlyphAdjustment({
    character,
    structureType,
    index,
    fontSize = [1, 1],
    level,
}: {
    character: string;
    structureType: string;
    index: number;
    fontSize?: [number, number];
    /** Mức CJK đang dùng, để chỉ chọn chữ thay thế hiển thị được. */
    level?: CjkExtLevel;
}) {
    const adjustment = findAdjustment(character, structureType, index, level) ?? DEFAULT_ADJUSTMENT;

    const glyph = adjustment[0] === '' ? character : adjustment[0];
    const scaleX = adjustment[1] * GLYPH_SCALE;
    const scaleY = adjustment[2] * GLYPH_SCALE;
    const [, , , rightMove, bottomMove, blankStartX, blankStartY, blankEndX, blankEndY] = adjustment;

    const width = `${blankEndX - blankStartX}em`;
    const height = `${blankEndY - blankStartY}em`;

    const style: CSSProperties = {
        display: 'inline-block',
        position: 'relative',
        transform: `scale(${scaleX * fontSize[0]}, ${scaleY * fontSize[1]})`,
        WebkitMaskImage: 'linear-gradient(#000, #000), linear-gradient(#000, #000)',
        WebkitMaskSize: `${width} ${height}, 100% 100%`,
        WebkitMaskPosition: `${blankStartX}em ${blankStartY}em, 0 0`,
        WebkitMaskRepeat: 'no-repeat',
        WebkitMaskComposite: 'destination-out',
        maskComposite: 'exclude',
    };

    return (
        <span style={style}>
            <span
                style={{
                    display: 'inline-block',
                    position: 'relative',
                    left: `${rightMove}em`,
                    top: `${bottomMove}em`,
                }}
            >
                {glyph}
            </span>
        </span>
    );
}
