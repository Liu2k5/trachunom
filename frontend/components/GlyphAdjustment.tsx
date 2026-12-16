import type { CSSProperties } from 'react';
import { inSupportedCjkRange } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';
import type { GlyphDictionary } from '@/lib/glyphMetrics';
import { ADJUSTMENTS } from '@/lib/glyphMetrics';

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


const DEFAULT_ADJUSTMENT: Adjustment = ['', 1, 1, 0, 0, 0, 0, 0, 0];

/**
 * Mức phóng to mỗi bộ khi ghép thành chữ: nới rộng một chút để các bộ sát nhau hơn.
 * Hình chữ ghép từ nhiều bộ được thu nhỏ đúng bằng mức này để vẫn nằm gọn trong ô vuông.
 */
export const GLYPH_SCALE = 1.1;

/**
 * Tìm điều chỉnh cho một bộ ở vị trí tương ứng trong cấu tạo (index = -1: mọi vị trí).
 *
 * Chữ thay thế chỉ được dùng khi chính nó hiển thị được với mức CJK đang chọn.
 * Ngược lại, khi bộ gốc không hiển thị được (ví dụ 𠃌 mới hơn 司), dòng điều chỉnh
 * có chữ thay thế hiển thị được vẫn được dùng để vẽ thay cho bộ gốc.
 */
export function findAdjustment(
    character: string,
    structureType: string,
    index: number,
    level?: CjkExtLevel,
): Adjustment | undefined {
    const characterCodePoint = character.codePointAt(0) ?? 0;
    const characterDisplayable = level == null || inSupportedCjkRange(characterCodePoint, level);

    for (const row of ADJUSTMENTS) {
        if (row.glyph !== character) {
            continue;
        }
        if (structureType === '') {
            // Việc điều chỉnh sau đây chỉ áp dụng cho các chữ không hiển thị được
            if (inSupportedCjkRange(characterCodePoint)) {
                continue;
            }
            // Chữ đứng riêng (không nằm trong cấu tạo bao): chỉ dùng dòng có
            // structureType rỗng, tránh áp nhầm điều chỉnh dành cho bộ trong cấu tạo
            if (row.structureType !== '') {
                continue;
            }
        } else if (row.structureType !== '' && !row.structureType.includes(structureType)) {
            // Có ký tự bao: khớp dòng ghi đúng ký tự bao đó (hoặc dòng rỗng = mọi trường hợp)
            continue;
        }
        if (row.index !== index && row.index !== -1) {
            continue;
        }

        if (!characterDisplayable) {
            // Bộ gốc không hiển thị được: chỉ dùng dòng có chữ thay thế hiển thị được
            if (row.substitute === '') {
                continue;
            }
            if (level != null && !inSupportedCjkRange(row.substitute.codePointAt(0) ?? 0, level)) {
                continue;
            }
            return [row.substitute, row.scaleX, row.scaleY, row.rightMove, row.bottomMove,
                row.blankStartX, row.blankStartY, row.blankEndX, row.blankEndY];
        }

        if (level != null && row.substitute !== '') {
            const substituteCodePoint = row.substitute.codePointAt(0) ?? 0;
            if (!inSupportedCjkRange(substituteCodePoint, level)) {
                continue;
            }
        }
        return [row.substitute, row.scaleX, row.scaleY, row.rightMove, row.bottomMove, row.blankStartX, row.blankStartY, row.blankEndX, row.blankEndY];
    }
    return undefined;
}

/**
 * Vẽ một bộ đã được căn chỉnh cho vừa ô của nó.
 *
 * @param character   chữ (bộ) cần vẽ
 * @param structureType ký tự bao của cấu tạo cha (⿰, ⿱, …), rỗng khi chữ đứng riêng
 * @param index       vị trí của bộ trong cấu tạo cha (-1 khi chữ đứng riêng)
 * @param fontSize    [tỉ lệ ngang, tỉ lệ dọc] so với cỡ chữ hiện tại
 * @param standalone  chữ đứng riêng: không nhân thêm GLYPH_SCALE của hình ghép
 */
export function GlyphAdjustment({
    character,
    structureType,
    index,
    fontSize = [1, 1],
    level,
    standalone = false,
}: {
    character: string;
    structureType: string;
    index: number;
    fontSize?: [number, number];
    /** Mức CJK đang dùng, để chỉ chọn chữ thay thế hiển thị được. */
    level?: CjkExtLevel;
    standalone?: boolean;
}) {
    const adjustment = findAdjustment(character, structureType, index, level) ?? DEFAULT_ADJUSTMENT;

    const glyph = adjustment[0] === '' ? character : adjustment[0];
    const baseScale = standalone ? 1 : GLYPH_SCALE;
    const scaleX = adjustment[1] * baseScale;
    const scaleY = adjustment[2] * baseScale;
    const [, , , rightMove, bottomMove, blankStartX, blankStartY, blankEndX, blankEndY] = adjustment;

    const width = `${blankEndX - blankStartX}em`;
    const height = `${blankEndY - blankStartY}em`;

    const style: CSSProperties = {
        display: 'inline-block',
        position: 'relative',
        verticalAlign: standalone ? 'top' : undefined,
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
