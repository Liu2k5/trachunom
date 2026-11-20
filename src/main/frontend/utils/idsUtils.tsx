export {
    normalizeIdsComponents,
    leafFormsForPosition,
};

import {IDS_COMPONENT_FORMS} from 'Frontend/utils/idsComponentFormTable';
import type {LeafPosition} from 'Frontend/utils/idsComponentFormTable';

/**
 * Tiền xử lý xâu IDS (Ideographic Description Sequence) ngay sau khi nhận từ dữ liệu:
 * thay một số chữ bằng dạng bộ phận tương ứng với vị trí của nó trong cấu tạo,
 * ví dụ 雨 ở vị trí trên cùng phải là ⻗, 金 ở vị trí trái cùng phải là 釒.
 * <p>
 * Chỉ đổi phần hiển thị; cấu trúc (ký tự bao và số toán hạng) được giữ nguyên.
 * Nếu không phân tích được xâu thì trả lại nguyên bản.
 */
function normalizeIdsComponents(ids: string | null | undefined): string {
    const text = (ids ?? '').trim();
    if (!text) {
        return '';
    }

    const tokens = Array.from(text);
    const cursor = {index: 0};
    let failed = false;

    const read = (parentOperator?: string, position?: number, operandCount?: number): string => {
        const token = tokens[cursor.index];
        cursor.index += 1;
        if (!token) {
            failed = true;
            return '';
        }

        const count = IDS_OPERAND_COUNT[token];
        if (count == null) {
            const leafPosition = parentOperator == null || position == null
                ? undefined
                : leafFormsForPosition(parentOperator, position, operandCount ?? 0);
            const replacement = leafPosition ? leafForms()[leafPosition][token] : undefined;
            return replacement ?? token;
        }

        let output = token;
        for (let index = 0; index < count; index++) {
            output += read(token, index, count);
        }
        return output;
    };

    const normalized = read();
    if (failed || cursor.index !== tokens.length) {
        // Xâu không đúng cú pháp IDS: giữ nguyên để không làm hỏng dữ liệu hiển thị
        return text;
    }
    return normalized;
}

/** Số toán hạng của từng ký tự mô tả cấu tạo. */
const IDS_OPERAND_COUNT: Record<string, number> = {
    '⿰': 2, '⿱': 2, '⿲': 3, '⿳': 3,
    '⿸': 2, '⿺': 2, '⿹': 2, '⿽': 2,
    '⿵': 2, '⿷': 2, '⿶': 2, '⿼': 2,
    '⿴': 2, '⿻': 2,
};

/**
 * Vị trí của một bộ trong cấu tạo. Trả về `undefined` cho các vị trí
 * không cần đổi dạng (giữa của ⿲/⿳, và mọi bộ của cấu tạo bao).
 */
function leafFormsForPosition(operator: string, index: number, operandCount: number): LeafPosition | undefined {
    switch (operator) {
        case '⿰':
            return index === 0 ? 'left' : 'right';
        case '⿲':
            if (index === 0) {
                return 'left';
            }
            return index === operandCount - 1 ? 'right' : undefined;
        case '⿱':
            return index === 0 ? 'top' : 'bottom';
        case '⿳':
            if (index === 0) {
                return 'top';
            }
            return index === operandCount - 1 ? 'bottom' : undefined;
        default:
            return undefined;
    }
}

/** Các dạng bộ phận theo vị trí — dữ liệu nằm trong bảng `idsComponentFormTable`. */
let leafFormIndex: Record<LeafPosition, Record<string, string>> | undefined;

function leafForms(): Record<LeafPosition, Record<string, string>> {
    if (!leafFormIndex) {
        const index: Record<LeafPosition, Record<string, string>> = {
            left: {},
            right: {},
            top: {},
            bottom: {},
        };
        IDS_COMPONENT_FORMS.forEach(row => {
            index[row.position][row.character] = row.form;
        });
        leafFormIndex = index;
    }
    return leafFormIndex;
}
