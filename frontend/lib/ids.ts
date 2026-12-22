import { IDS_COMPONENT_FORMS } from '@/lib/idsComponentFormTable';
import type { LeafPosition } from '@/lib/idsComponentFormTable';
import { findStructureMetrics } from '@/lib/structureMetrics';

/** Số toán hạng (bộ con) của từng ký tự mô tả cấu tạo. */
export const IDS_OPERAND_COUNT: Record<string, number> = {
    '⿰': 2, '⿱': 2,
    '⿲': 3, '⿳': 3,
    '⿸': 2, '⿺': 2, '⿹': 2, '⿽': 2,
    '⿵': 2, '⿷': 2, '⿶': 2, '⿼': 2,
    '⿴': 2, '⿻': 2,
};

/** Ký tự bao hợp lệ (dùng để kiểm tra công thức đã đủ bộ hay chưa). */
export const IDS_OPERATORS = Object.keys(IDS_OPERAND_COUNT);

/** Gợi ý cách bố trí các bộ của từng ký tự bao (hiển thị ở nút bấm). */
export const IDS_OPERATOR_HINTS: Record<string, string> = {
    '⿰': '⿰ — trái | phải',
    '⿱': '⿱ — trên / dưới',
    '⿲': '⿲ — trái | giữa | phải',
    '⿳': '⿳ — trên / giữa / dưới',
    '⿸': '⿸ — bao trên-trái, bộ con ở dưới-phải',
    '⿺': '⿺ — bao dưới-trái, bộ con ở trên-phải',
    '⿹': '⿹ — bao trên-phải, bộ con ở dưới-trái',
    '⿽': '⿽ — bao dưới-phải, bộ con ở trên-trái',
    '⿵': '⿵ — bao phía trên, bộ con ở dưới',
    '⿷': '⿷ — bao bên trái, bộ con ở bên phải',
    '⿶': '⿶ — bao phía dưới, bộ con ở trên',
    '⿼': '⿼ — bao bên phải, bộ con ở bên trái',
    '⿴': '⿴ — bao quanh, bộ con ở trong',
    '⿻': '⿻ — hai bộ chồng lên nhau',
};

export const HORIZONTAL_OPERATORS = ['⿰', '⿲'];
export const VERTICAL_OPERATORS = ['⿱', '⿳'];
export const STACK_OPERATORS = ['⿻'];
export const WRAP_OPERATORS = ['⿸', '⿺', '⿹', '⿽', '⿵', '⿷', '⿶', '⿼', '⿴'];

/**
 * Vị trí ô trong của cấu tạo bao: chữ bao phủ toàn ô, bộ con nằm trong
 * ô nhỏ ở vị trí tương ứng.
 */
export const WRAP_LAYOUT: Record<
    string,
    { justify: 'start' | 'center' | 'end'; align: 'start' | 'center' | 'end' }
> = {
    '⿸': { justify: 'end', align: 'end' },
    '⿺': { justify: 'end', align: 'start' },
    '⿹': { justify: 'start', align: 'end' },
    '⿽': { justify: 'start', align: 'start' },
    '⿵': { justify: 'center', align: 'end' },
    '⿷': { justify: 'end', align: 'center' },
    '⿶': { justify: 'center', align: 'start' },
    '⿼': { justify: 'start', align: 'center' },
    '⿴': { justify: 'center', align: 'center' },
};

export type IdsNode =
    | { kind: 'leaf'; character: string }
    | { kind: 'operator'; operator: string; children: IdsNode[] };

/** Vị trí của một bộ trong cấu tạo (dùng để đổi sang dạng bộ phận tương ứng). */
export function leafFormsForPosition(
    operator: string,
    index: number,
    operandCount: number,
): LeafPosition | undefined {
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

/**
 * Chuẩn hoá xâu IDS ngay khi nhận từ dữ liệu: đổi một số chữ sang dạng bộ phận
 * theo vị trí, ví dụ 雨 ở trên thành ⻗, 金 ở bên trái thành 釒.
 * Chỉ đổi phần hiển thị, cấu trúc xâu được giữ nguyên.
 */
export function normalizeIdsComponents(ids: string | null | undefined): string {
    const text = (ids ?? '').trim();
    if (!text) {
        return '';
    }

    const tokens = Array.from(text);
    const cursor = { index: 0 };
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
            const leafPosition =
                parentOperator == null || position == null
                    ? undefined
                    : leafFormsForPosition(parentOperator, position, operandCount ?? 0);
            // const replacement = leafPosition ? leafForms()[leafPosition][token] : undefined;
            // return replacement ?? token;
            return token;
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

/**
 * Phân tích xâu IDS thành cây. Trả về `null` khi xâu sai cú pháp hoặc còn
 * thiếu bộ (công thức đang gõ dở).
 */
export function parseIdsTree(ids: string | null | undefined): IdsNode | null {
    const tokens = Array.from(ids ?? '');
    if (tokens.length === 0) {
        return null;
    }
    const cursor = { index: 0 };

    const read = (): IdsNode | null => {
        const token = tokens[cursor.index];
        cursor.index += 1;
        if (!token) {
            return null;
        }
        const operandCount = IDS_OPERAND_COUNT[token];
        if (operandCount == null) {
            return { kind: 'leaf', character: token };
        }
        const children: IdsNode[] = [];
        for (let index = 0; index < operandCount; index++) {
            const child = read();
            if (!child) {
                return null;
            }
            children.push(child);
        }
        return { kind: 'operator', operator: token, children };
    };

    const root = read();
    if (!root || cursor.index !== tokens.length) {
        return null;
    }
    return root;
}

/** Kích thước một ô cấu tạo, đơn vị em (1 em = đúng ô vuông của một chữ). */
export type IdsSize = { width: number; height: number };

const DEFAULT_SIZE: IdsSize = { width: 1, height: 1 };

/** Kích thước của một bộ lá: lấy từ bảng metrics ở frontend, mặc định 1×1. */
export function leafSize(character: string | undefined | null): IdsSize {
    const metrics = findStructureMetrics(character);
    return {
        width: metrics?.width ?? 1,
        height: metrics?.height ?? 1,
    };
}

/**
 * Gộp kích thước các bộ con: cấu tạo dọc cộng chiều cao, cấu tạo ngang cộng
 * chiều rộng, cấu tạo bao lấy phần dư quanh ô trong (innerWidth / innerHeight).
 */
export function combineSizes(operator: string, children: IdsSize[]): IdsSize {
    if (children.length === 0) {
        return DEFAULT_SIZE;
    }
    const widths = children.map(child => child.width || 1);
    const heights = children.map(child => child.height || 1);

    if (STACK_OPERATORS.includes(operator)) {
        return { width: Math.max(...widths), height: Math.max(...heights) };
    }
    if (VERTICAL_OPERATORS.includes(operator)) {
        return { width: Math.max(...widths), height: heights.reduce((total, value) => total + value, 0) };
    }
    // Mặc định (kể cả ⿰ ⿲) bố trí ngang
    return { width: widths.reduce((total, value) => total + value, 0), height: Math.max(...heights) };
}

/** Kích thước viền của cấu tạo bao theo từng mặt được bao (mỗi mặt 0.1 đơn vị). */
export type WrapBorder = {
    top: number;
    right: number;
    bottom: number;
    left: number;
};

/** Độ dày viền cho mỗi mặt được cấu tạo bao che phủ. */
export const WRAP_BORDER_SIDE = 0.8;

const WRAP_SIDES: Record<
    string,
    { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean }
> = {
    '⿸': { top: true, left: true },
    '⿺': { bottom: true, left: true },
    '⿹': { top: true, right: true },
    '⿽': { bottom: true, right: true },
    '⿵': { top: true },
    '⿶': { bottom: true },
    '⿷': { left: true },
    '⿼': { right: true },
    '⿴': { top: true, right: true, bottom: true, left: true },
};

/** Kích thước viền bốn phía của một cấu tạo bao. */
export function wrapBorderFor(operator: string): WrapBorder {
    const sides = WRAP_SIDES[operator] ?? {};
    return {
        top: sides.top ? WRAP_BORDER_SIDE : 0,
        right: sides.right ? WRAP_BORDER_SIDE : 0,
        bottom: sides.bottom ? WRAP_BORDER_SIDE : 0,
        left: sides.left ? WRAP_BORDER_SIDE : 0,
    };
}

/**
 * Kích thước tổng thể của cấu tạo bao.
 *
 * Mặc định dùng công thức kích thước thành phần bên trong + viền của các mặt
 * được bao. Trường hợp thành phần bao đã xác định ô trong bằng cả innerWidth
 * và innerHeight thì giữ cách tính theo ô trong đó (không cộng thêm viền).
 */
export function wrapSizeFor(
    operator: string,
    inner: IdsSize,
    wrapperCharacter?: string | null,
    wrapperSize?: IdsSize,
): IdsSize {
    const metrics = findStructureMetrics(wrapperCharacter);
    if (metrics?.innerWidth != null && metrics?.innerHeight != null) {
        const outer = wrapperSize ?? {
            width: metrics.width ?? 1,
            height: metrics.height ?? 1,
        };
        const inside = innerSizeFor(wrapperCharacter, outer);
        return {
            width: Math.max(outer.width, (inner.width || 1) + Math.max(outer.width - inside.width, 0)),
            height: Math.max(outer.height, (inner.height || 1) + Math.max(outer.height - inside.height, 0)),
        };
    }
    const border = wrapBorderFor(operator);
    return {
        width: (inner.width || 1) + border.left + border.right,
        height: (inner.height || 1) + border.top + border.bottom,
    };
}

/** Kích thước ô trong của cấu tạo bao (phần chữ bao chừa ra cho bộ con). */
export function innerSizeFor(character: string | undefined | null, wrapperSize: IdsSize): IdsSize {
    const metrics = findStructureMetrics(character);
    return {
        width: metrics?.innerWidth ?? wrapperSize.width / 2,
        height: metrics?.innerHeight ?? wrapperSize.height / 2,
    };
}

/**
 * Kích thước của cả cây cấu tạo. `sizeOfLeaf` cho phép truyền cách tính kích
 * thước của từng bộ lá (mặc định lấy theo bảng metrics).
 */
export function measureIdsTree(
    node: IdsNode | null,
    sizeOfLeaf: (character: string) => IdsSize = leafSize,
): IdsSize {
    if (!node) {
        return DEFAULT_SIZE;
    }
    if (node.kind === 'leaf') {
        return sizeOfLeaf(node.character);
    }

    const children = node.children.map(child => measureIdsTree(child, sizeOfLeaf));
    if (WRAP_OPERATORS.includes(node.operator) && node.children.length > 0) {
        const wrapper = node.children[0];
        const wrapperSize = children[0] ?? DEFAULT_SIZE;
        const inner = children[1] ?? wrapperSize;
        return wrapSizeFor(
            node.operator,
            inner,
            wrapper.kind === 'leaf' ? wrapper.character : undefined,
            wrapperSize,
        );
    }
    return combineSizes(node.operator, children);
}

/** Xâu IDS của một mắt (mắt lá trả về chính chữ đó). */
export function idsNodeToString(node: IdsNode): string {
    if (node.kind === 'leaf') {
        return node.character;
    }
    return node.operator + node.children.map(idsNodeToString).join('');
}

/** Các bộ lá theo đúng thứ tự xuất hiện. */
export function collectLeaves(node: IdsNode | null, output: string[] = []): string[] {
    if (!node) {
        return output;
    }
    if (node.kind === 'leaf') {
        output.push(node.character);
        return output;
    }
    node.children.forEach(child => collectLeaves(child, output));
    return output;
}
