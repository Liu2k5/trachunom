import {
    HORIZONTAL_OPERATORS,
    IDS_OPERATORS,
    STACK_OPERATORS,
    VERTICAL_OPERATORS,
    WRAP_OPERATORS,
} from '@/lib/ids';
import { ADJUSTMENTS } from '@/lib/glyphMetrics';
import { shapeFromIds } from '@/lib/shape';
import type { ShapeNodeData } from '@/lib/shape';

/**
 * Tái cấu trúc cây cấu tạo trước khi vẽ — tương đương `adjustStructureTree`
 * trong `utils/entityUtils.tsx` của bản Vaadin.
 *
 * Một số chữ được ghi bằng cấu tạo bao lồng cấu tạo khác (ví dụ ⿶ + ⿺辶豕 + ⿰亻十).
 * Nếu vẽ thẳng theo ký tự bao thì bộ bao sẽ đè lên bộ con, nên bản cũ đổi lại thành
 * một cấu tạo tương đương mà bộ bao chỉ ôm phần cần ôm (⿺辶[⿰亻十豕]).
 */

/** Ký tự bao ba toán hạng. */
const TRIPLE_OPERATORS = ['⿳', '⿲'];

/** Một token: ký tự bao (chuỗi) hoặc một mắt đã dựng sẵn (chữ đơn / cấu tạo con). */
export type ShapeToken = string | ShapeNodeData;

function isOperator(token: ShapeToken): token is string {
    return typeof token === 'string';
}

/** Đổi một mắt thành dãy token tiền tố: [ký tự bao, …các bộ]. */
export function tokensFromShape(node: ShapeNodeData): ShapeToken[] {
    const children = (node.children ?? []).filter(child => child != null);
    // Mắt đã thay bằng chữ có thật: là một token nguyên vẹn, không tách tiếp
    if (children.length === 0 || node.substituted) {
        return [node];
    }
    return [node.operator ?? '', ...children.flatMap(child => tokensFromShape(child))];
}

/** Dựng lại cây từ dãy token tiền tố. */
export function shapeFromTokens(tokens: ShapeToken[]): ShapeNodeData | null {
    if (tokens.length === 0) {
        return null;
    }
    const [head, ...rest] = tokens;
    if (!isOperator(head)) {
        return head;
    }

    const operands = splitShapeSequence(tokens);
    const children = operands
        .map(operand => shapeFromTokens(operand))
        .filter((child): child is ShapeNodeData => child != null);
    if (children.length === 0) {
        return rest.length > 0 ? null : { character: '' };
    }
    return { operator: head, children };
}

/**
 * Tách dãy token của một cấu tạo thành các dãy token của từng bộ con.
 * Bản port của `splitStructureSequence` (bản Vaadin).
 */
export function splitShapeSequence(input: ShapeToken[]): ShapeToken[][] {
    let inputSequence = input.slice(1);
    const output: ShapeToken[][] = [];
    let queue: ShapeToken[] = [];
    const structureDescriptionQueue: string[] = [];
    let tempSequence: ShapeToken[] = [];

    while (inputSequence.length > 0) {
        const fetchedValue = inputSequence[0];
        queue.push(fetchedValue);
        tempSequence.push(fetchedValue);
        inputSequence = inputSequence.slice(1);

        if (!isOperator(fetchedValue)) {
            if (structureDescriptionQueue.length === 0) {
                queue = [];
                output.push(tempSequence);
                tempSequence = [];
            }

            const lastDescription = structureDescriptionQueue[structureDescriptionQueue.length - 1];
            const triple = TRIPLE_OPERATORS.includes(lastDescription);
            while (
                (!triple &&
                    queue.length >= 2 &&
                    !isOperator(queue[queue.length - 2]) &&
                    !isOperator(queue[queue.length - 1])) ||
                (triple &&
                    queue.length >= 3 &&
                    !isOperator(queue[queue.length - 3]) &&
                    !isOperator(queue[queue.length - 2]) &&
                    !isOperator(queue[queue.length - 1]))
            ) {
                if (triple) {
                    queue.pop();
                    queue.pop();
                    queue.pop();
                    queue.pop();
                } else {
                    queue.pop();
                    queue.pop();
                    queue.pop();
                }
                // Chỗ trống cho bộ còn thiếu (dữ liệu không đủ bộ)
                queue.push({ character: '' });
                structureDescriptionQueue.pop();
            }

            if (queue.length === 1) {
                queue = [];
                output.push(tempSequence);
                tempSequence = [];
            }
        } else {
            structureDescriptionQueue.push(fetchedValue);
        }
    }

    return output;
}

/**
 * Viết lại dãy token khi cấu tạo là cấu tạo bao. Bản port của `adjustStructureTree`
 * (bản Vaadin): ba trường hợp bộ bao ôm chữ đơn, ôm cấu tạo khác, hoặc ôm cấu tạo bao.
 */
export function adjustShapeTokens(input: ShapeToken[]): ShapeToken[] {
    if (input.length === 0) {
        return input;
    }
    const stTypeDes = input[0];
    if (!isOperator(stTypeDes) || !WRAP_OPERATORS.includes(stTypeDes)) {
        return input;
    }

    const splittedSequences = splitShapeSequence(input);
    if (splittedSequences.length <= 1) {
        return input;
    }

    const firstStTypeDes = splittedSequences[0][0];
    const firstStSequence = isOperator(firstStTypeDes)
        ? adjustShapeTokens(splittedSequences[0].slice(1))
        : [];
    const firstStSequences = isOperator(firstStTypeDes)
        ? splitShapeSequence([firstStTypeDes, ...firstStSequence])
        : [];
    const secondSequences = splittedSequences[1] ?? [];

    // Trường hợp 1: bộ bao ôm một chữ đơn — giữ nguyên
    if (!isOperator(firstStTypeDes)) {
        return [stTypeDes, firstStTypeDes, ...secondSequences];
    }

    const firstType = firstStTypeDes;

    // Trường hợp 2: bộ bao ôm một cấu tạo không phải cấu tạo bao
    if (!WRAP_OPERATORS.includes(firstType)) {
        if (firstStSequences.length < 2) {
            return [stTypeDes, ...splittedSequences.flat()];
        }
        const [firstOperand, secondOperand] = firstStSequences;

        if (stTypeDes === '⿺' && firstType === '⿰') {
            // 𥙩
            return ['⿰', ...firstOperand, '⿺', ...secondOperand, ...secondSequences];
        }
        if (stTypeDes === '⿺' && firstType === '⿱') {
            // 黙
            return ['⿱', '⿰', ...firstOperand, ...secondSequences, ...secondOperand];
        }
        if (stTypeDes === '⿹' && firstType === '⿰') {
            // 穎
            return ['⿰', '⿱', ...firstOperand, ...secondSequences, ...secondOperand];
        }
        if (stTypeDes === '⿹' && firstType === '⿱') {
            // 羅
            return ['⿱', ...firstOperand, '⿰', ...secondSequences, ...secondOperand];
        }
        if (stTypeDes === '⿸' && firstType === '⿰') {
            // 修
            return ['⿰', ...firstOperand, '⿱', ...secondOperand, ...secondSequences];
        }
        if (stTypeDes === '⿸' && firstType === '⿱') {
            return ['⿱', ...firstOperand, '⿰', ...secondOperand, ...secondSequences];
        }
        if (stTypeDes === '⿽' && firstType === '⿱') {
            return ['⿱', '⿰', ...secondSequences, ...firstOperand, ...secondOperand];
        }
        if (stTypeDes === '⿽' && firstType === '⿰') {
            return ['⿰', '⿱', ...secondSequences, ...firstOperand, ...secondOperand];
        }
        if (stTypeDes === '⿴' && firstType === '⿰') {
            return ['⿲', ...firstOperand, ...secondSequences, ...secondOperand];
        }
        if (stTypeDes === '⿴' && firstType === '⿱') {
            return ['⿳', ...firstOperand, ...secondSequences, ...secondOperand];
        }
        if (stTypeDes === '⿵' && firstType === '⿱') {
            return ['⿱', ...firstOperand, '⿴', ...secondOperand, ...secondSequences];
        }
        if (stTypeDes === '⿷' && firstType === '⿰') {
            return ['⿰', ...firstOperand, '⿴', ...secondOperand, ...secondSequences];
        }
        if (stTypeDes === '⿶' && firstType === '⿱') {
            return ['⿱', '⿴', ...firstOperand, ...secondSequences, ...secondOperand];
        }
        if (stTypeDes === '⿼' && firstType === '⿰') {
            return ['⿰', ...firstOperand, '⿴', ...secondOperand, ...secondSequences];
        }

        return [stTypeDes, ...splittedSequences.flat()];
    }

    // Trường hợp 3: bộ bao ôm một cấu tạo bao
    if (firstStSequences.length < 2) {
        return [stTypeDes, ...splittedSequences.flat()];
    }
    const [firstOperand, secondOperand] = firstStSequences;

    if (stTypeDes === '⿺' && firstType === '⿺') {
        // 𱑐
        return ['⿺', ...firstOperand, '⿰', ...secondOperand, ...secondSequences];
    }
    if (stTypeDes === '⿶' && firstType === '⿺') {
        // 逐 ⿶什 — 辶 ôm cả bộ còn lại
        return ['⿺', ...firstOperand, '⿰', ...secondSequences, ...secondOperand];
    }
    if (stTypeDes === '⿹' && firstType === '⿹') {
        // giả định ⿹羅車
        return ['⿱', ...firstOperand, '⿹', ...secondOperand, ...secondSequences];
    }

    return [stTypeDes, ...splittedSequences.flat()];
}

/** Chữ do dữ liệu sinh ra chứ không phải ký tự thật (ví dụ "[Cấu tạo #940]"). */
function isPlaceholderCharacter(character: string | undefined): boolean {
    return !character || character.startsWith('[');
}

/**
 * Các chữ nằm ở toán hạng đầu của một cấu tạo bao và chưa có bộ con — đây là
 * những chữ cần tra IDS chi tiết để `adjustShapeTokens` biết có phải tái cấu
 * trúc hay không (backend chỉ trả IDS gốc, không phân tích sẵn bộ con).
 */
export function collectWrapOperandCharacters(
    node: ShapeNodeData,
    output: string[] = [],
    firstOfWrap = false,
    depth = 0,
): string[] {
    if (depth > 8 || node.substituted) {
        return output;
    }
    const children = (node.children ?? []).filter(child => child != null);
    if (children.length === 0) {
        if (firstOfWrap && !isPlaceholderCharacter(node.character) && node.character) {
            output.push(node.character);
        }
        return output;
    }
    const wrap = node.operator != null && WRAP_OPERATORS.includes(node.operator);
    children.forEach((child, index) =>
        collectWrapOperandCharacters(child, output, wrap && index === 0, depth + 1),
    );
    return output;
}

/**
 * Cặp (cấu tạo bao ngoài, cấu tạo của bộ bao) có thuộc trường hợp được tái cấu
 * trúc trong `adjustShapeTokens` hay không.
 */
function canRestructure(outerOperator: string, firstOperator: string): boolean {
    switch (outerOperator) {
        case '⿺':
            return firstOperator === '⿰' || firstOperator === '⿱' || firstOperator === '⿺';
        case '⿹':
            return firstOperator === '⿰' || firstOperator === '⿱' || firstOperator === '⿹';
        case '⿸':
            return firstOperator === '⿰' || firstOperator === '⿱';
        case '⿽':
            return firstOperator === '⿱' || firstOperator === '⿰';
        case '⿴':
            return firstOperator === '⿰' || firstOperator === '⿱';
        case '⿵':
            return firstOperator === '⿱';
        case '⿷':
            return firstOperator === '⿰';
        case '⿶':
            return firstOperator === '⿱' || firstOperator === '⿺';
        case '⿼':
            return firstOperator === '⿰';
        default:
            return false;
    }
}

/** Chữ có dòng điều chỉnh ghép khi nằm ở vị trí bộ bao của cấu tạo bao hay không. */
function hasWrapAdjustment(character: string, operator: string): boolean {
    return ADJUSTMENTS.some(
        row =>
            row.glyph === character &&
            row.structureType.includes(operator) &&
            (row.index === 0 || row.index === -1),
    );
}

/**
 * Thay toán hạng đầu (là một chữ đơn) của cấu tạo bao bằng cấu tạo con của chính
 * chữ đó, dùng IDS đã tra sẵn. Nhờ vậy `adjustShapeTokens` nhìn được một tầng
 * sâu hơn mà backend vẫn trả IDS gốc.
 *
 * Chỉ mở rộng khi thật sự cần cho việc tái cấu trúc: bộ bao đã có dòng điều
 * chỉnh ghép riêng (ví dụ 虍 → 虎 trong ⿸…) thì giữ nguyên chữ để vẽ bằng chính
 * glyph đó, không tách theo IDS của nó (tránh hiện các bộ rời như ⺊/七).
 */
export function expandWrapOperands(
    node: ShapeNodeData,
    idsByCharacter: Map<string, string>,
    depth = 0,
): ShapeNodeData {
    if (depth > 8 || node.substituted) {
        return node;
    }
    const children = (node.children ?? []).filter(child => child != null);
    if (children.length === 0) {
        return node;
    }
    const wrap = node.operator != null && WRAP_OPERATORS.includes(node.operator);
    const mapped = children.map((child, index) => {
        const prepared =
            wrap && index === 0 ? expandWrapOperand(child, idsByCharacter, node.operator ?? '') : child;
        return expandWrapOperands(prepared, idsByCharacter, depth + 1);
    });
    return { ...node, children: mapped };
}

/** Mở rộng một toán hạng nếu nó là chữ đơn có IDS chi tiết và cần cho tái cấu trúc. */
function expandWrapOperand(
    node: ShapeNodeData,
    idsByCharacter: Map<string, string>,
    outerOperator: string,
): ShapeNodeData {
    if (node.substituted) {
        return node;
    }
    if ((node.children ?? []).filter(child => child != null).length > 0) {
        return node;
    }
    const character = node.character ?? '';
    if (isPlaceholderCharacter(character)) {
        return node;
    }
    // Bộ bao có bảng điều chỉnh ghép riêng: dùng glyph (hoặc chữ thay thế) như
    // thiết kế, không tách nhỏ theo IDS của chính nó
    if (hasWrapAdjustment(character, outerOperator)) {
        return node;
    }
    const ids = idsByCharacter.get(character);
    if (!ids) {
        return node;
    }
    const built = shapeFromIds(ids);
    if (!built || built.character === character || (built.children ?? []).length === 0) {
        return node;
    }
    // Chỉ mở rộng khi cấu trúc của chữ này thực sự tạo ra một trường hợp tái
    // cấu trúc cho cấu tạo bao ngoài
    if (!built.operator || !canRestructure(outerOperator, built.operator)) {
        return node;
    }
    return built;
}

/**
 * Áp dụng việc tái cấu trúc cho cả cây: xử lý các bộ con trước rồi mới tới mắt hiện tại.
 */
export function adjustShapeTree(node: ShapeNodeData, depth = 0): ShapeNodeData {
    const children = (node.children ?? []).filter(child => child != null);
    if (children.length === 0 || depth > 8) {
        return node;
    }

    const adjustedChildren = children.map(child => adjustShapeTree(child, depth + 1));
    const current: ShapeNodeData = { ...node, children: adjustedChildren };

    // Chỉ cấu tạo bao mới cần viết lại; các cấu tạo khác giữ nguyên cây
    if (!current.operator || !WRAP_OPERATORS.includes(current.operator)) {
        return current;
    }

    const tokens = tokensFromShape(current);
    if (tokens.length <= 1) {
        return current;
    }
    const adjusted = shapeFromTokens(adjustShapeTokens(tokens));
    return adjusted ?? current;
}

/** Các nhóm ký tự bao, dùng khi cần kiểm tra nhanh trong component. */
export const SHAPE_GROUPS = {
    structureTypes: IDS_OPERATORS,
    vertical: VERTICAL_OPERATORS,
    horizontal: HORIZONTAL_OPERATORS,
    wrap: WRAP_OPERATORS,
    stack: STACK_OPERATORS,
    triple: TRIPLE_OPERATORS,
};
