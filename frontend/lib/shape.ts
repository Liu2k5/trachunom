import { inSupportedCjkRange } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';
import { measureIdsTree, normalizeIdsComponents, parseIdsTree } from '@/lib/ids';
import type { IdsNode, IdsSize } from '@/lib/ids';
import { findStructureMetrics } from '@/lib/structureMetrics';

/** Một mắt của hình chữ: chữ đơn hoặc ký tự bao + các bộ con. */
export type ShapeNodeData = {
    id?: number;
    character?: string;
    operator?: string;
    children?: ShapeNodeData[];
    /** Mắt đã được thay bằng chữ có thật: chỉ vẽ chữ, các bộ con chỉ dùng để đo. */
    substituted?: boolean;
    /** Kích thước đã biết của chữ thay thế (lấy từ bảng metrics), nếu có. */
    size?: IdsSize;
};

/** Chữ do dữ liệu sinh ra chứ không phải một ký tự thật (ví dụ "[Cấu tạo #940]"). */
export function isShapePlaceholder(character: string | undefined): boolean {
    return !character || character.startsWith('[');
}

/** Đổi cây IDS thành cây để vẽ (IDS là dạng chuẩn của chữ, đã chuẩn hoá bộ phận). */
export function shapeFromIds(ids: string | null | undefined): ShapeNodeData | null {
    const tree = parseIdsTree(normalizeIdsComponents(ids));
    if (!tree) {
        return null;
    }
    const convert = (node: IdsNode): ShapeNodeData =>
        node.kind === 'leaf'
            ? { character: node.character }
            : { operator: node.operator, children: node.children.map(convert) };
    return convert(tree);
}

/** Xâu IDS của một mắt (chữ đơn trả về chính chữ đó). */
export function shapeNodeToIds(node: ShapeNodeData): string {
    const children = (node.children ?? []).filter(child => child != null);
    if (children.length === 0) {
        return node.character ?? '';
    }
    return (node.operator ?? '') + children.map(shapeNodeToIds).join('');
}

/** Xâu IDS của mọi cấu tạo con (bỏ mắt gốc vì gốc chính là chữ đang vẽ). */
export function collectShapeSubIds(node: ShapeNodeData, output: string[] = []): string[] {
    for (const child of (node.children ?? []).filter(item => item != null)) {
        if ((child.children ?? []).length > 0) {
            const ids = shapeNodeToIds(child);
            if (ids) {
                output.push(ids);
            }
            collectShapeSubIds(child, output);
        }
    }
    return output;
}

/** Kích thước của một chữ trong bảng metrics, chỉ khi có đủ cả width lẫn height. */
export function metricsSizeOf(character: string | undefined): IdsSize | undefined {
    const metrics = findStructureMetrics(character);
    return metrics?.width != null && metrics?.height != null
        ? { width: metrics.width, height: metrics.height }
        : undefined;
}

/**
 * Kích thước của một bộ lá: ưu tiên bảng metrics; nếu bảng chưa đủ thì tính đệ
 * quy từ IDS của chính chữ đó và của các bộ con (ví dụ 朝 = ⿰龺月 nên rộng 2;
 * 拙 = ⿰扌出 với 出 = ⿱屮凵 nên cao 2, bằng hai lần 小).
 */
export function sizeOfCharacter(
    character: string,
    idsByCharacter: Map<string, string>,
    depth = 0,
    visiting: Set<string> = new Set(),
): IdsSize {
    const metrics = findStructureMetrics(character);
    if (metrics?.width != null && metrics?.height != null) {
        return { width: metrics.width, height: metrics.height };
    }
    const ids = idsByCharacter.get(character)?.trim();
    let measured: IdsSize | undefined;
    if (ids && ids !== character && depth < 6 && !visiting.has(character)) {
        const tree = parseIdsTree(normalizeIdsComponents(ids));
        if (tree) {
            const nextVisiting = new Set(visiting);
            nextVisiting.add(character);
            measured = measureIdsTree(tree, leaf =>
                sizeOfCharacter(leaf, idsByCharacter, depth + 1, nextVisiting),
            );
        }
    }
    return {
        width: metrics?.width ?? measured?.width ?? 1,
        height: metrics?.height ?? measured?.height ?? 1,
    };
}

/** Các chữ lá của một hình (chỉ những mắt không có bộ con). */
export function collectShapeLeafCharacters(node: ShapeNodeData, output: string[] = []): string[] {
    const children = (node.children ?? []).filter(child => child != null);
    if (children.length === 0) {
        if (node.character && !isShapePlaceholder(node.character)) {
            output.push(node.character);
        }
        return output;
    }
    children.forEach(child => collectShapeLeafCharacters(child, output));
    return output;
}

/**
 * Gán kích thước cho các bộ lá mà bảng metrics chưa xác định đủ width/height,
 * dựa trên IDS của chính chữ đó. Nhờ vậy việc chia ô cho các bộ con (⿰, ⿱…)
 * dùng đúng tỉ lệ thật của từng thành phần.
 */
export function applyCharacterSizes(
    node: ShapeNodeData,
    idsByCharacter: Map<string, string>,
    depth = 0,
): ShapeNodeData {
    if (depth > 8) {
        return node;
    }
    const children = (node.children ?? []).filter(child => child != null);
    if (children.length === 0) {
        const character = node.character ?? '';
        if (node.substituted || !character || isShapePlaceholder(character) || node.size) {
            return node;
        }
        const metrics = findStructureMetrics(character);
        if (metrics?.width != null && metrics?.height != null) {
            return node;
        }
        return { ...node, size: sizeOfCharacter(character, idsByCharacter) };
    }
    return {
        ...node,
        children: children.map(child => applyCharacterSizes(child, idsByCharacter, depth + 1)),
    };
}

/**
 * Gán kích thước đã biết cho các mắt theo xâu IDS của chúng.
 *
 * Một xâu cấu tạo con (ví dụ {@code ⿱幺小}) được so với bảng `structureMetrics`:
 * nếu ứng với một chữ có đủ width và height thì dùng luôn kích thước đó, còn
 * không thì để trống và `DrawStructureTree` tiếp tục chia nhỏ để tính.
 */
export function applyShapeSizes(
    node: ShapeNodeData,
    sizes: Map<string, IdsSize> | undefined,
): ShapeNodeData {
    if (!sizes || sizes.size === 0 || node.substituted) {
        return node;
    }
    const children = (node.children ?? []).filter(child => child != null);
    if (children.length === 0) {
        return node;
    }

    const mapped: ShapeNodeData = {
        ...node,
        children: children.map(child => applyShapeSizes(child, sizes)),
    };
    const own = sizes.get(shapeNodeToIds(node));
    return own ? { ...mapped, size: own } : mapped;
}

/**
 * Thay một cấu tạo con đã có chữ trong dữ liệu bằng chính chữ đó, để hình vẽ
 * dùng lại ký tự có thật thay vì ghép lại từ các bộ (giống `SubstitutedGlyph`
 * của bản cũ).
 *
 * Các bộ con được giữ lại để đo kích thước: chữ thay thế chỉ có kích thước riêng
 * khi bảng `structureMetrics` có cả width lẫn height, còn không thì kích thước
 * được tính đệ quy từ chính cấu tạo con.
 */
export function applyShapeSubstitutions(
    node: ShapeNodeData,
    substitutions: Map<string, string> | undefined,
    sizes?: Map<string, IdsSize>,
    root = true,
): ShapeNodeData {
    const children = (node.children ?? []).filter(child => child != null);
    if (root) {
        if (children.length === 0) {
            return node;
        }
        return {
            ...node,
            children: children.map(child => applyShapeSubstitutions(child, substitutions, sizes, false)),
        };
    }

    const ids = shapeNodeToIds(node);
    const replacement = substitutions?.get(ids);
    if (replacement) {
        return {
            character: replacement,
            substituted: true,
            children,
            size: sizes?.get(ids) ?? metricsSizeOf(replacement),
        };
    }
    if (children.length === 0) {
        return node;
    }
    return {
        ...node,
        children: children.map(child => applyShapeSubstitutions(child, substitutions, sizes, false)),
    };
}

/** Chữ có hiển thị được với mức CJK đang chọn không. */
export function isDisplayable(character: string | undefined, level?: CjkExtLevel): boolean {
    const codepoint = character?.codePointAt(0);
    return codepoint != null && inSupportedCjkRange(codepoint, level);
}

/** Các bộ lá chưa hiển thị được và chưa biết cấu tạo của chính nó. */
export function collectUnresolvedLeaves(
    node: ShapeNodeData,
    level: CjkExtLevel | undefined,
    output = new Set<number>(),
): Set<number> {
    // Mắt đã thay bằng chữ có thật: không cần mở rộng thêm
    if (node.substituted) {
        return output;
    }
    const children = (node.children ?? []).filter(child => child != null);
    if (children.length > 0) {
        children.forEach(child => collectUnresolvedLeaves(child, level, output));
        return output;
    }
    const codepoint = node.character?.codePointAt(0);
    if (codepoint != null && !isShapePlaceholder(node.character) && !inSupportedCjkRange(codepoint, level)) {
        output.add(codepoint);
    }
    return output;
}

/**
 * Mở rộng những bộ lá mà mức CJK hiện tại không hiển thị được thành cấu tạo của
 * chính bộ đó (giống bước `DrawStructure` đệ quy của bản Vaadin). `idsByCharacter`
 * là bảng chữ → xâu IDS đã tra sẵn.
 */
export function expandShapeWithIds(
    node: ShapeNodeData,
    idsByCharacter: Map<string, string>,
    level?: CjkExtLevel,
    depth = 0,
): ShapeNodeData {
    if (depth > 6) {
        return node;
    }
    if (node.substituted) {
        return node;
    }

    const children = (node.children ?? []).filter(child => child != null);
    if (children.length > 0) {
        return {
            ...node,
            children: children.map(child => expandShapeWithIds(child, idsByCharacter, level, depth)),
        };
    }

    const character = node.character ?? '';
    if (isShapePlaceholder(character) || isDisplayable(character, level)) {
        return node;
    }

    const ids = idsByCharacter.get(character);
    if (!ids) {
        return node;
    }
    const built = shapeFromIds(ids);
    // IDS chỉ gồm đúng một chữ (ví dụ "爫") thì vẽ luôn chữ đó, tránh lặp vô hạn
    if (!built || built.character === character) {
        return node;
    }
    return expandShapeWithIds(built, idsByCharacter, level, depth + 1);
}
