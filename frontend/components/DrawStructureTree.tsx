'use client';

import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { GLYPH_SCALE, GlyphAdjustment, findAdjustment } from '@/components/GlyphAdjustment';
import { CJK_EXT_CHANGED, getCjkLevel, inSupportedCjkRange } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';
import {
    HORIZONTAL_OPERATORS,
    STACK_OPERATORS,
    VERTICAL_OPERATORS,
    WRAP_LAYOUT,
    WRAP_OPERATORS,
    collectLeaves,
    combineSizes,
    innerSizeFor,
    leafSize,
    normalizeIdsComponents,
    parseIdsTree,
} from '@/lib/ids';
import type { IdsSize } from '@/lib/ids';
import { adjustShapeTree, collectWrapOperandCharacters, expandWrapOperands } from '@/lib/structureAdjust';
import {
    applyCharacterSizes,
    collectShapeLeafCharacters,
    collectUnresolvedLeaves,
    expandShapeWithIds,
    isShapePlaceholder,
} from '@/lib/shape';
import type { ShapeNodeData } from '@/lib/shape';
import { findStructureMetrics } from '@/lib/structureMetrics';

/** Số lượt mở rộng bộ lá tối đa (mỗi lượt tra thêm một tầng cấu tạo). */
const MAX_EXPAND_ROUNDS = 6;
/** Xâu IDS của các chữ đã tra, dùng lại cho mọi chỗ hiển thị. */
const characterIdsCache = new Map<number, string | null>();

/** Tra xâu IDS của nhiều chữ trong một lần gọi. */
async function loadCharacterIds(codepoints: number[]): Promise<Map<string, string>> {
    const result = new Map<string, string>();
    const missing: number[] = [];

    codepoints.forEach(codepoint => {
        const cached = characterIdsCache.get(codepoint);
        if (cached === undefined) {
            missing.push(codepoint);
        } else if (cached) {
            result.set(String.fromCodePoint(codepoint), cached);
        }
    });

    if (missing.length > 0) {
        try {
            const response = await fetch(`/api/characters?unicodes=${missing.join(',')}`);
            const characters = response.ok
                ? ((await response.json()) as { unicode?: number; character?: string; ids?: string }[])
                : [];
            const found = new Map<number, { character?: string; ids?: string }>();
            (characters ?? []).forEach(item => {
                if (item?.unicode != null) {
                    found.set(item.unicode, item);
                }
            });

            missing.forEach(codepoint => {
                const item = found.get(codepoint);
                const ids = item?.ids?.trim() ?? '';
                characterIdsCache.set(codepoint, ids || null);
                if (ids && item?.character) {
                    result.set(item.character, ids);
                }
            });
        } catch {
            missing.forEach(codepoint => characterIdsCache.set(codepoint, null));
        }
    }

    return result;
}

/**
 * Ô ngoài danh nghĩa của bộ bao trong cấu tạo bao: theo bảng metrics (width /
 * height mặc định 1), KHÔNG theo kích thước suy từ IDS của chính chữ đó.
 *
 * Ví dụ 虍 có IDS ⿸⿱⺊②七 nên kích thước suy từ IDS là 1.5×2, nhưng khi làm bộ
 * bao của ⿸ thì ô ngoài của nó là 1×1; innerWidth / innerHeight (0.8 × 0.45)
 * là tính theo ô 1×1 đó.
 */
function wrapOuterSize(character: string | undefined, measured: IdsSize): IdsSize {
    if (!character) {
        return measured;
    }
    const metrics = findStructureMetrics(character);
    return { width: metrics?.width ?? 1, height: metrics?.height ?? 1 };
}

/** Số tầng chữ con tối đa khi tra IDS để tính kích thước. */
const MAX_SIZE_ID_DEPTH = 4;

/**
 * Tra IDS của các chữ và cả các bộ lá con của chúng (nhiều tầng), để phép đo
 * kích thước nhất quán: ví dụ 拙 = ⿰扌出 và 出 = ⿱屮凵 nên 出 cao gấp đôi 小.
 */
async function loadCharacterIdsDeep(characters: string[]): Promise<Map<string, string>> {
    const result = new Map<string, string>();
    const seen = new Set<string>();
    let pending = Array.from(new Set(characters.filter(character => character.length > 0)));
    for (let depth = 0; depth < MAX_SIZE_ID_DEPTH && pending.length > 0; depth++) {
        const codepoints = pending
            .map(character => character.codePointAt(0))
            .filter((codepoint): codepoint is number => codepoint != null);
        const loaded = await loadCharacterIds(codepoints);
        const next: string[] = [];
        loaded.forEach((ids, character) => {
            if (!seen.has(character)) {
                seen.add(character);
                result.set(character, ids);
            }
            const tree = parseIdsTree(normalizeIdsComponents(ids));
            if (!tree) {
                return;
            }
            collectLeaves(tree).forEach(leaf => {
                if (leaf && !seen.has(leaf) && !next.includes(leaf)) {
                    next.push(leaf);
                }
            });
        });
        pending = next.filter(character => !seen.has(character));
    }
    return result;
}

/** Kích thước (em) của một mắt, dùng để chia ô cho các bộ con. */
function measureNode(node: ShapeNodeData): IdsSize {
    // Mắt đã thay bằng chữ có thật và chữ đó có kích thước riêng trong bảng metrics
    if (node.size) {
        return node.size;
    }

    const children = (node.children ?? []).filter(child => child != null);
    // Mắt lá: lấy kích thước riêng nếu có, không thì 1×1
    if (children.length === 0) {
        return leafSize(node.character);
    }

    // Mắt cấu tạo (hoặc chữ thay thế chưa có kích thước): luôn tính đệ quy từ
    // các bộ con — chia IDS xuống từng kí tự rồi cộng width / height.
    const sizes = children.map(measureNode);
    const operator = node.operator ?? '';

    if (WRAP_OPERATORS.includes(operator)) {
        const wrapperSize = wrapOuterSize(children[0]?.character, sizes[0]);
        const inner = sizes[1] ?? wrapperSize;
        const inside = innerSizeFor(children[0]?.character, wrapperSize);
        return {
            width: Math.max(wrapperSize.width, (inner.width || 1) + Math.max(wrapperSize.width - inside.width, 0)),
            height: Math.max(wrapperSize.height, (inner.height || 1) + Math.max(wrapperSize.height - inside.height, 0)),
        };
    }
    return combineSizes(operator, sizes);
}

type Placement = { node: ShapeNodeData; box: IdsSize; left: number; top: number };

/**
 * Chia ô của một mắt cho các bộ con, theo đúng cách `DrawStructureTree` bản Vaadin:
 * - cấu tạo ngang: chia theo bề rộng, bộ đầu hẹp lại (0.8) và bộ sau nới ra (1.2)
 *   khi bộ đầu không nhỏ hơn;
 * - cấu tạo dọc: chia theo chiều cao;
 * - cấu tạo bao: bộ bao phủ cả ô, bộ con nằm trong ô trong theo hướng mở của bộ bao;
 * - cấu tạo chồng: cả hai bộ cùng phủ kín ô.
 */
function placeChildren(node: ShapeNodeData, box: IdsSize): Placement[] {
    const children = (node.children ?? []).filter(child => child != null);
    const sizes = children.map(measureNode);
    const operator = node.operator ?? '';

    if (WRAP_OPERATORS.includes(operator) && children.length > 0) {
        // Tỉ lệ ô trong tính theo kích thước danh nghĩa của bộ bao (metrics),
        // không theo kích thước suy từ IDS của nó
        const wrapperSize = wrapOuterSize(children[0].character, sizes[0]);
        const inside = innerSizeFor(children[0].character, wrapperSize);
        const innerWidthRatio = wrapperSize.width > 0 ? inside.width / wrapperSize.width : 0.5;
        const innerHeightRatio = wrapperSize.height > 0 ? inside.height / wrapperSize.height : 0.5;
        const innerBox: IdsSize = {
            width: box.width * innerWidthRatio,
            height: box.height * innerHeightRatio,
        };
        const layout = WRAP_LAYOUT[operator] ?? { justify: 'center', align: 'center' };
        const left =
            layout.justify === 'start'
                ? 0
                : layout.justify === 'center'
                  ? (box.width - innerBox.width) / 2
                  : box.width - innerBox.width;
        const top =
            layout.align === 'start'
                ? 0
                : layout.align === 'center'
                  ? (box.height - innerBox.height) / 2
                  : box.height - innerBox.height;

        const placements: Placement[] = [{ node: children[0], box, left: 0, top: 0 }];
        if (children[1]) {
            placements.push({ node: children[1], box: innerBox, left, top });
        }
        return placements;
    }

    if (STACK_OPERATORS.includes(operator)) {
        return children.map(child => ({ node: child, box, left: 0, top: 0 }));
    }

    if (VERTICAL_OPERATORS.includes(operator)) {
        const totalHeight = sizes.reduce((total, size) => total + size.height, 0) || 1;
        const ratios = sizes.map(size => size.height / totalHeight);
        let top = 0;
        return children.map((child, index) => {
            const placement = {
                node: child,
                box: { width: box.width, height: box.height * ratios[index] },
                left: 0,
                top,
            };
            top += placement.box.height;
            return placement;
        });
    }

    // Còn lại xếp ngang (kể cả khi cấu tạo không có ký tự bao)
    const totalWidth = sizes.reduce((total, size) => total + size.width, 0) || 1;
    const ratios = HORIZONTAL_OPERATORS.includes(operator)
        ? sizes.map(size => size.width / totalWidth)
        : sizes.map(() => 1 / sizes.length);

    // Bộ đầu trong cấu tạo ngang thường được font vẽ hơi rộng, thu lại một chút
    if (ratios.length === 2 && ratios[0] >= ratios[1]) {
        ratios[0] *= 0.8;
        ratios[1] *= 1.2;
        // Chuẩn hoá lại để các bộ luôn nằm gọn trong ô vuông
        const total = ratios[0] + ratios[1] || 1;
        ratios[0] /= total;
        ratios[1] /= total;
    }

    let left = 0;
    return children.map((child, index) => {
        const placement = {
            node: child,
            box: { width: box.width * ratios[index], height: box.height },
            left,
            top: 0,
        };
        left += placement.box.width;
        return placement;
    });
}

function StructureTreeNode({
    node,
    box,
    left,
    top,
    index,
    parentOperator,
    level,
    root,
}: {
    node: ShapeNodeData;
    box: IdsSize;
    left: number;
    top: number;
    index: number;
    parentOperator?: string;
    level?: CjkExtLevel;
    root?: boolean;
}) {
    const children = (node.children ?? []).filter(child => child != null);
    // Hình chữ ghép từ nhiều bộ: mỗi bộ đã được phóng to GLYPH_SCALE lần nên
    // phải thu nhỏ cả hình đúng mức đó để không tràn ra ngoài ô vuông 1em.
    const composite = root && children.length > 0;

    const style: CSSProperties = root
        ? {
              display: 'block',
              position: 'relative',
              width: '100%',
              height: '100%',
              lineHeight: 1,
              transform: composite ? `scale(${1 / GLYPH_SCALE})` : undefined,
              transformOrigin: 'center',
          }
        : {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'absolute',
              left: `${left}em`,
              top: `${top}em`,
              width: `${box.width}em`,
              height: `${box.height}em`,
              lineHeight: 1,
              boxSizing: 'border-box',
              overflow: 'visible',
          };

    // Mắt đã thay bằng chữ có thật thì vẽ chữ đó, các bộ con chỉ dùng để đo
    if (children.length === 0 || node.substituted) {
        const character = node.character ?? '';
        const codepoint = character.codePointAt(0);
        // Chỉ vẽ những chữ nằm trong khoảng hiển thị đã chọn; chữ còn lại (không
        // mở rộng được thành cấu tạo) chỉ để chỗ trống.
        const unsupported =
            level != null && codepoint != null && !inSupportedCjkRange(codepoint, level);
        // Bộ mới hơn mức hiển thị vẫn vẽ được nếu có dòng điều chỉnh thay bằng
        // một chữ tương thích (ví dụ 𠃌 → 司)
        const substitute = unsupported
            ? findAdjustment(character, parentOperator ?? '', index, level)
            : undefined;
        const hidden = isShapePlaceholder(character) || (unsupported && substitute == null);

        return (
            <span style={style}>
                {hidden ? (
                    <span style={{ fontSize: '0.5em', color: 'var(--wiki-muted)' }}>—</span>
                ) : (
                    <span style={{ fontSize: `${box.height}em`, lineHeight: 1, whiteSpace: 'nowrap' }}>
                        <GlyphAdjustment
                            character={character}
                            structureType={parentOperator ?? ''}
                            index={index}
                            level={level}
                            fontSize={[box.height > 0 ? box.width / box.height : 1, 1]}
                        />
                    </span>
                )}
            </span>
        );
    }

    return (
        <span style={style}>
            {placeChildren(node, box).map((placement, childIndex) => (
                <StructureTreeNode
                    key={`${placement.node.id ?? placement.node.character ?? 'node'}-${childIndex}`}
                    node={placement.node}
                    box={placement.box}
                    left={placement.left}
                    top={placement.top}
                    index={childIndex}
                    parentOperator={node.operator}
                    level={level}
                />
            ))}
        </span>
    );
}

/**
 * Vẽ hình một chữ từ cấu tạo của nó, tương đương `DrawStructureTree` của bản Vaadin:
 *
 * - mỗi bộ con được chia ô theo kích thước thật (`structureMetrics`) và căn chỉnh
 *   bằng `GlyphAdjustment` (scale, dịch, cắt bớt, chữ thay thế);
 * - bộ lá nào mức CJK hiện tại không hiển thị được thì được mở rộng thành cấu tạo
 *   của chính bộ đó, đệ quy như `DrawStructure` bản cũ.
 */
export default function DrawStructureTree({
    shape,
    sizeEm = 1,
    level: levelProp,
}: {
    shape: ShapeNodeData;
    sizeEm?: number;
    level?: CjkExtLevel;
}) {
    const [level, setLevel] = useState<CjkExtLevel | undefined>(levelProp);
    const [expanded, setExpanded] = useState<ShapeNodeData>(() => adjustShapeTree(shape));

    // Đổi mức hiển thị CJK ở công cụ tương thích là phải dựng lại hình chữ
    useEffect(() => {
        const sync = () => setLevel(levelProp ?? getCjkLevel());
        sync();
        if (levelProp != null) {
            return;
        }
        window.addEventListener(CJK_EXT_CHANGED, sync);
        return () => window.removeEventListener(CJK_EXT_CHANGED, sync);
    }, [levelProp]);

    useEffect(() => {
        let cancelled = false;

        const run = async () => {
            let current = shape;
            for (let round = 0; round < MAX_EXPAND_ROUNDS; round++) {
                const unresolved = Array.from(collectUnresolvedLeaves(current, level));
                if (unresolved.length === 0) {
                    break;
                }
                const idsByCharacter = await loadCharacterIds(unresolved);
                if (idsByCharacter.size === 0) {
                    break;
                }
                const next = expandShapeWithIds(current, idsByCharacter, level);
                if (JSON.stringify(next) === JSON.stringify(current)) {
                    break;
                }
                current = next;
            }

            // Backend chỉ trả IDS gốc: toán hạng đầu của cấu tạo bao được tra IDS
            // chi tiết ngay tại đây, chỉ khi cần cho việc tái cấu trúc
            const wrapOperands = Array.from(new Set(collectWrapOperandCharacters(current)));
            const wrapCodepoints = wrapOperands
                .map(character => character.codePointAt(0))
                .filter((codepoint): codepoint is number => codepoint != null);
            if (wrapCodepoints.length > 0) {
                const idsByCharacter = await loadCharacterIds(wrapCodepoints);
                if (idsByCharacter.size > 0) {
                    current = expandWrapOperands(current, idsByCharacter);
                }
            }

            // Kích thước bộ lá: bảng metrics không phủ hết, nên với những chữ còn
            // thiếu số đo thì tính từ IDS của chính chữ đó và các bộ con (朝 = ⿰龺月
            // nên rộng 2; 出 = ⿱屮凵 nên cao 2)
            const leafCharacters = Array.from(new Set(collectShapeLeafCharacters(current)));
            if (leafCharacters.length > 0) {
                const idsByCharacter = await loadCharacterIdsDeep(leafCharacters);
                if (idsByCharacter.size > 0) {
                    current = applyCharacterSizes(current, idsByCharacter);
                }
            }

            if (!cancelled) {
                setExpanded(adjustShapeTree(current));
            }
        };

        run().catch(() => setExpanded(adjustShapeTree(shape)));

        return () => {
            cancelled = true;
        };
    }, [shape, level]);

    // Hình chữ luôn nằm trong một ô vuông 1em × 1em; các bộ chia theo tỉ lệ bên trong ô đó
    const box: IdsSize = { width: 1, height: 1 };
    return (
        <span
            className="nom-shape"
            style={{
                fontSize: `${sizeEm}em`,
                display: 'inline-block',
                width: '1em',
                height: '1em',
                lineHeight: 1,
                verticalAlign: 'top',
            }}
        >
            <StructureTreeNode node={expanded} box={box} left={0} top={0} index={-1} level={level} root />
        </span>
    );
}
