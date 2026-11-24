import {useEffect, useMemo, useState} from 'react';
import type {CSSProperties} from 'react';
import type Structure from 'Frontend/generated/com/liu/trachunom/entity/structure/Structure';
import {StructureService} from 'Frontend/generated/endpoints';
import {DrawStructure, DrawStructureNode, DrawStructureTree} from 'Frontend/utils/entityUtils';
import {GlyphAdjustment} from 'Frontend/utils/glyphAdjustment';
import {findStructureMetrics} from 'Frontend/utils/structureMetricsTable';

export {
    COMPOSITION_OPERATORS,
    COMPOSITION_OPERATOR_HINTS,
    parseComposition,
    isCompositionComplete,
    collectCompositionLeaves,
    collectCompositionSubIds,
    countCompositionLeaves,
    applySubstitutions,
    nodeToIds,
    CompositionPreview,
};

export type {CompositionNode};

/** Số toán hạng (bộ con) của từng ký tự mô tả cấu tạo. */
const OPERAND_COUNT: Record<string, number> = {
    '⿰': 2, '⿱': 2,
    '⿲': 3, '⿳': 3,
    '⿸': 2, '⿺': 2, '⿹': 2, '⿽': 2,
    '⿵': 2, '⿷': 2, '⿶': 2, '⿼': 2,
    '⿴': 2, '⿻': 2,
};

/** Thứ tự hiển thị trên bảng ký tự cấu tạo. */
const COMPOSITION_OPERATORS = [
    '⿰', '⿱', '⿲', '⿳',
    '⿸', '⿺', '⿹', '⿽',
    '⿵', '⿷', '⿶', '⿼',
    '⿴', '⿻',
];

/** Gợi ý cách bố trí các bộ của từng ký tự cấu tạo. */
const COMPOSITION_OPERATOR_HINTS: Record<string, string> = {
    '⿰': '⿰ — trái | phải',
    '⿱': '⿱ — trên / dưới',
    '⿲': '⿲ — trái | giữa | phải',
    '⿳': '⿳ — trên / giữa / dưới',
    '⿸': '⿸ — bộ bao trên-trái, con ở dưới-phải',
    '⿺': '⿺ — bộ bao dưới-trái, con ở trên-phải',
    '⿹': '⿹ — bộ bao trên-phải, con ở dưới-trái',
    '⿽': '⿽ — bộ bao dưới-phải, con ở trên-trái',
    '⿵': '⿵ — bộ bao phía trên, con ở dưới',
    '⿷': '⿷ — bộ bao bên trái, con ở phải',
    '⿶': '⿶ — bộ bao phía dưới, con ở trên',
    '⿼': '⿼ — bộ bao bên phải, con ở trái',
    '⿴': '⿴ — bộ bao quanh, con ở trong',
    '⿻': '⿻ — hai bộ chồng lên nhau',
};

const HORIZONTAL_OPERATORS = ['⿰', '⿲'];
const VERTICAL_OPERATORS = ['⿱', '⿳'];

/**
 * Cách đặt ô chứa bộ con thứ hai trong cấu tạo bao — giống bảng switch
 * `justification` / `alignment` trong `DrawStructureTree` của entityUtils.
 */
const WRAP_LAYOUT: Record<string, { justify: 'start' | 'center' | 'end'; align: 'start' | 'center' | 'end' }> = {
    '⿸': {justify: 'end', align: 'end'},
    '⿺': {justify: 'end', align: 'start'},
    '⿹': {justify: 'start', align: 'end'},
    '⿽': {justify: 'start', align: 'start'},
    '⿵': {justify: 'center', align: 'end'},
    '⿷': {justify: 'end', align: 'center'},
    '⿶': {justify: 'center', align: 'start'},
    '⿼': {justify: 'start', align: 'center'},
    '⿴': {justify: 'center', align: 'center'},
};

type CompositionNode =
    | { kind: 'leaf'; character: string }
    | { kind: 'empty' }
    | { kind: 'compound'; operator: string; children: CompositionNode[] };

/** Kích thước cấu tạo của một chữ, lấy từ bảng structure. */
type StructureMetrics = {
    structureId: number;
    width: number;
    height: number;
    innerWidth: number;
    innerHeight: number;
};

/** Cây cấu tạo đã kèm kích thước thật để bố trí. */
type MeasuredNode = {
    node: CompositionNode;
    width: number;
    height: number;
    metrics?: StructureMetrics;
    children?: MeasuredNode[];
    /** Cả cụm đều có dữ liệu cấu tạo — dùng được tỉ lệ thật để căn chỉnh. */
    hasMetrics: boolean;
};

/** Lập chỉ mục cấu tạo theo mã Unicode của chữ. */
function buildStructureIndex(structures: Structure[]): Map<number, Structure> {
    const index = new Map<number, Structure>();
    structures.forEach(structure => {
        const unicode = structure?.character?.unicode;
        if (unicode == null || structure?.id == null) {
            return;
        }
        index.set(unicode, structure);
    });
    return index;
}

/** Kích thước cấu tạo của một chữ đơn (nếu chữ có trong cơ sở dữ liệu). */
function findLeafMetrics(character: string, index: Map<number, Structure>): StructureMetrics | undefined {
    const codePoint = character.codePointAt(0);
    if (codePoint == null) {
        return undefined;
    }
    const structure = index.get(codePoint);
    if (structure?.id == null) {
        return undefined;
    }
    // Kích thước lấy từ bảng metrics ở frontend, không còn lưu trong CSDL
    const metrics = findStructureMetrics(character);
    const width = metrics?.width ?? 1;
    const height = metrics?.height ?? 1;
    return {
        structureId: structure.id,
        width,
        height,
        innerWidth: metrics?.innerWidth ?? width / (4/3),
        innerHeight: metrics?.innerHeight ?? height / (4/3),
    };
}

/**
 * Gộp kích thước các bộ con — cùng quy tắc với `aggregateStructureWidthHeight`
 * trong entityUtils: cấu tạo dọc cộng chiều cao, cấu tạo ngang cộng chiều rộng,
 * cấu tạo bao lấy phần dư quanh ô trong (innerWidth / innerHeight).
 */
function combineSizes(operator: string, children: MeasuredNode[]): [number, number] {
    if (children.length === 0) {
        return [1, 1];
    }

    const widths = children.map(child => child.width || 1);
    const heights = children.map(child => child.height || 1);

    if (WRAP_LAYOUT[operator]) {
        const wrapper = children[0];
        const inner = children[1] ?? children[0];
        const innerWidth = wrapper.metrics?.innerWidth ?? wrapper.width / 2;
        const innerHeight = wrapper.metrics?.innerHeight ?? wrapper.height / 2;
        const restWidth = Math.max(wrapper.width - innerWidth, 0);
        const restHeight = Math.max(wrapper.height - innerHeight, 0);
        return [
            Math.max(wrapper.width, (inner.width || 1) + restWidth),
            Math.max(wrapper.height, (inner.height || 1) + restHeight),
        ];
    }

    if (operator === '⿻') {
        return [Math.max(...widths), Math.max(...heights)];
    }
    if (VERTICAL_OPERATORS.includes(operator)) {
        return [Math.max(...widths), heights.reduce((total, value) => total + value, 0)];
    }
    if (HORIZONTAL_OPERATORS.includes(operator)) {
        return [widths.reduce((total, value) => total + value, 0), Math.max(...heights)];
    }
    return [Math.max(...widths), Math.max(...heights)];
}

/** Dựng cây cấu tạo kèm kích thước thật của từng bộ. */
function measureComposition(node: CompositionNode | null, index: Map<number, Structure>): MeasuredNode | null {
    if (!node) {
        return null;
    }
    if (node.kind === 'empty') {
        return {node, width: 1, height: 1, hasMetrics: false};
    }
    if (node.kind === 'leaf') {
        const metrics = findLeafMetrics(node.character, index);
        return {
            node,
            width: metrics?.width ?? 1,
            height: metrics?.height ?? 1,
            metrics,
            hasMetrics: metrics != null,
        };
    }

    const children = node.children
        .map(child => measureComposition(child, index))
        .filter((child): child is MeasuredNode => child != null);

    const [width, height] = combineSizes(node.operator, children);
    return {
        node,
        width,
        height,
        children,
        hasMetrics: children.length > 0 && children.every(child => child.hasMetrics),
    };
}

/**
 * Đọc một chuỗi ký tự theo cú pháp tiền tố (prefix) của IDS.
 * Ký tự cấu tạo lấy số toán hạng theo {@link OPERAND_COUNT}; thiếu toán hạng thì
 * sinh ra nút `empty` để người dùng thấy chỗ còn trống khi đang soạn.
 */
function parseSequence(tokens: string[], cursor: { index: number }): CompositionNode | null {
    if (cursor.index >= tokens.length) {
        return null;
    }

    const token = tokens[cursor.index];
    cursor.index += 1;

    if (!token.trim()) {
        return parseSequence(tokens, cursor);
    }

    const operandCount = OPERAND_COUNT[token];
    if (operandCount == null) {
        return {kind: 'leaf', character: token};
    }

    const children: CompositionNode[] = [];
    for (let index = 0; index < operandCount; index++) {
        const child = parseSequence(tokens, cursor);
        if (!child) {
            break;
        }
        children.push(child);
    }
    while (children.length < operandCount) {
        children.push({kind: 'empty'});
    }

    return {kind: 'compound', operator: token, children};
}

/** Phân tích chuỗi mô tả cấu tạo thành cây cấu tạo. */
function parseComposition(text: string | null | undefined): CompositionNode | null {
    const tokens = Array.from(text ?? '');
    if (!tokens.some(token => token.trim().length > 0)) {
        return null;
    }

    // Đọc hết chuỗi: phần dư (không có ký tự bao) được xếp cạnh nhau như ⿰
    const cursor = {index: 0};
    const roots: CompositionNode[] = [];
    while (cursor.index < tokens.length) {
        const node = parseSequence(tokens, cursor);
        if (!node) {
            break;
        }
        roots.push(node);
    }

    if (roots.length === 0) {
        return null;
    }
    if (roots.length === 1) {
        return roots[0];
    }
    return {kind: 'compound', operator: '⿰', children: roots};
}

/** Lấy các chữ (bộ) lá theo đúng thứ tự xuất hiện. */
function collectCompositionLeaves(node: CompositionNode | null, output: string[] = []): string[] {
    if (!node) {
        return output;
    }
    if (node.kind === 'leaf') {
        output.push(node.character);
        return output;
    }
    if (node.kind === 'compound') {
        node.children.forEach(child => collectCompositionLeaves(child, output));
    }
    return output;
}

/** Số chữ (bộ) lá của cây cấu tạo. */
function countCompositionLeaves(node: CompositionNode | null): number {
    return collectCompositionLeaves(node).length;
}

/** Xâu IDS tiền tố của một nút; rỗng khi nhánh còn ô trống (công thức đang gõ dở). */
function nodeToIds(node: CompositionNode): string {
    if (node.kind === 'leaf') {
        return node.character;
    }
    if (node.kind === 'empty') {
        return '';
    }
    return node.operator + node.children.map(child => nodeToIds(child)).join('');
}

/**
 * Xâu IDS của mọi cấu tạo con, gốc đứng đầu (thứ tự duyệt trước).
 * Cấu tạo còn ô trống bị bỏ qua vì chưa đủ bộ để tra chữ.
 */
function collectCompositionSubIds(node: CompositionNode | null, output: string[] = []): string[] {
    if (!node || node.kind !== 'compound') {
        return output;
    }
    const ids = nodeToIds(node);
    if (ids) {
        output.push(ids);
    }
    node.children.forEach(child => collectCompositionSubIds(child, output));
    return output;
}

/**
 * Thay các cấu tạo con đã có chữ trong dữ liệu (ids trùng khớp) bằng chính chữ đó,
 * để phần xem trước vẽ lại đúng hình chữ đã định nghĩa thay vì ghép từ các bộ.
 */
function applySubstitutions(
    node: CompositionNode | null,
    substitutions?: Map<string, string>
): CompositionNode | null {
    if (!node || !substitutions || substitutions.size === 0) {
        return node;
    }
    if (node.kind !== 'compound') {
        return node;
    }
    const ids = nodeToIds(node);
    const substitute = ids ? substitutions.get(ids) : undefined;
    if (substitute) {
        return {kind: 'leaf', character: substitute};
    }
    return {
        kind: 'compound',
        operator: node.operator,
        children: node.children.map(child => applySubstitutions(child, substitutions) ?? child),
    };
}

/** Cấu tạo đã đầy đủ chưa — còn ô trống nghĩa là người dùng đang gõ dở. */
function isCompositionComplete(node: CompositionNode | null): boolean {
    if (!node) {
        return false;
    }
    if (node.kind === 'empty') {
        return false;
    }
    if (node.kind === 'compound') {
        return node.children.every(child => isCompositionComplete(child));
    }
    return true;
}

const centred: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    lineHeight: 1,
    overflow: 'visible',
    minWidth: 0,
    minHeight: 0,
};

/**
 * Chuyển cây cấu tạo thành dãy token tiền tố mà `DrawStructureTree` của entityUtils hiểu được
 * (ký tự bao và structureId của từng bộ).
 * <p>
 * Trả về `null` khi có bộ chưa có dữ liệu cấu tạo, hoặc khi toán hạng đầu của gốc là một cấu tạo
 * lồng — `DrawStructureTree` dùng toán hạng đầu để đọc innerWidth / innerHeight nên cần nó là chữ đơn.
 */
function toStructureTokens(node: CompositionNode | null, index: Map<number, Structure>): (string | number)[] | null {
    if (!node || node.kind === 'empty') {
        return null;
    }
    if (node.kind === 'leaf') {
        const metrics = findLeafMetrics(node.character, index);
        return metrics ? [metrics.structureId] : null;
    }
    if (node.children.length === 0 || node.children[0].kind !== 'leaf') {
        return null;
    }

    const tokens: (string | number)[] = [node.operator];
    for (const child of node.children) {
        const childTokens = toStructureTokens(child, index);
        if (!childTokens) {
            return null;
        }
        tokens.push(...childTokens);
    }
    return tokens;
}

function MeasuredNodeView({measured, widthEm, heightEm, parentOperator, index}: {
    measured: MeasuredNode;
    widthEm: number;
    heightEm: number;
    parentOperator?: string;
    index?: number;
}): JSX.Element {
    const node = measured.node;
    const box: CSSProperties = {
        position: 'relative',
        width: `${widthEm}em`,
        height: `${heightEm}em`,
    };

    if (node.kind === 'empty') {
        return (
            <div style={{...centred, ...box}}>
                <div
                    style={{
                        ...centred,
                        width: '100%',
                        height: '100%',
                        border: '1px dashed var(--lumo-contrast-30pct)',
                        borderRadius: '2px',
                        color: 'var(--lumo-contrast-40pct)',
                        fontSize: `${Math.max(Math.min(widthEm, heightEm) * 0.4, 0.6)}em`,
                    }}
                    title='Chỗ còn trống — hãy chèn thêm một bộ'
                >
                    ?
                </div>
            </div>
        );
    }

    if (node.kind === 'leaf') {
        // Có dữ liệu cấu tạo thì vẽ bằng DrawStructure, chưa có thì dùng GlyphAdjustment.
        // Truyền ký tự bao, vị trí và độ lớn ô xuống để GlyphAdjustment dùng đúng bảng
        // hiệu chỉnh như những khu vực khác (DrawStructureTree): fontSize là kích thước ô
        // tính theo bội số của cỡ chữ gốc.
        const glyphBoxScale: [number, number] = [heightEm > 0 ? widthEm / heightEm : 1, 1];
        const glyph = measured.metrics
            ? <DrawStructureNode
                structureId={measured.metrics.structureId}
                parentStructureType={parentOperator ?? ''}
                index={index ?? -1}
                fontSize={glyphBoxScale}
                key={measured.metrics.structureId}
            />
            : parentOperator
                ? <GlyphAdjustment
                    structureType={parentOperator}
                    index={index ?? 0}
                    fontSize={glyphBoxScale}
                    character={node.character}
                />
                : node.character;
        return (
            <div style={{...centred, ...box}}>
                <div
                    style={{
                        display: 'inline-block',
                        // Chữ gốc cao bằng ô; GlyphAdjustment bên trong tự co giãn
                        // theo chiều rộng ô nên không cần bóp thêm ở đây.
                        fontSize: `${heightEm}em`,
                        lineHeight: 1,
                        whiteSpace: 'nowrap',
                    }}
                >
                    {glyph}
                </div>
            </div>
        );
    }

    const children = measured.children ?? [];

    // ⿻ — các bộ chồng khít lên nhau
    if (node.operator === '⿻') {
        return (
            <div style={box}>
                {children.map((child, childIndex) => (
                    <div key={childIndex} style={{...centred, position: 'absolute', inset: 0}}>
                        <MeasuredNodeView
                            measured={child}
                            widthEm={widthEm}
                            heightEm={heightEm}
                            parentOperator={node.operator}
                            index={childIndex}
                        />
                    </div>
                ))}
            </div>
        );
    }

    // Cấu tạo bao: bộ thứ nhất phủ toàn bộ ô, bộ thứ hai nằm trong ô innerWidth x innerHeight.
    // Chưa có dữ liệu cấu tạo thì ô trong lấy đơn giản bằng 1/2 ô ngoài.
    const wrapLayout = WRAP_LAYOUT[node.operator];
    if (wrapLayout) {
        const wrapper = children[0];
        const inner = children[1] ?? wrapper;
        const wrapperMetrics = wrapper?.metrics;
        const innerWidthEm = wrapperMetrics
            ? widthEm * (wrapperMetrics.innerWidth / (wrapperMetrics.width || 1))
            : widthEm / 2;
        const innerHeightEm = wrapperMetrics
            ? heightEm * (wrapperMetrics.innerHeight / (wrapperMetrics.height || 1))
            : heightEm / 2;

        const leftEm = wrapLayout.justify === 'start'
            ? 0
            : wrapLayout.justify === 'center'
                ? (widthEm - innerWidthEm) / 2
                : widthEm - innerWidthEm;
        const topEm = wrapLayout.align === 'start'
            ? 0
            : wrapLayout.align === 'center'
                ? (heightEm - innerHeightEm) / 2
                : heightEm - innerHeightEm;

        return (
            <div style={box}>
                <div style={{...centred, position: 'absolute', inset: 0}}>
                    <MeasuredNodeView
                        measured={wrapper}
                        widthEm={widthEm}
                        heightEm={heightEm}
                        parentOperator={node.operator}
                        index={0}
                    />
                </div>
                <div
                    style={{
                        ...centred,
                        position: 'absolute',
                        left: `${leftEm}em`,
                        top: `${topEm}em`,
                        width: `${innerWidthEm}em`,
                        height: `${innerHeightEm}em`,
                    }}
                >
                    <MeasuredNodeView
                        measured={inner}
                        widthEm={innerWidthEm}
                        heightEm={innerHeightEm}
                        parentOperator={node.operator}
                        index={1}
                    />
                </div>
            </div>
        );
    }

    // Cấu tạo tuyến tính: có dữ liệu thì chia theo tỉ lệ thật, chưa có thì chia đều
    // (1/2 với hai bộ, 1/3 với ba bộ).
    const vertical = VERTICAL_OPERATORS.includes(node.operator);
    const childCount = children.length || 1;
    const total = children.reduce((sum, child) => sum + ((vertical ? child.height : child.width) || 1), 0) || 1;

    let offset = 0;
    return (
        <div style={box}>
            {children.map((child, childIndex) => {
                const share = measured.hasMetrics
                    ? ((vertical ? child.height : child.width) || 1) / total
                    : 1 / childCount;
                const size = (vertical ? heightEm : widthEm) * share;
                const childWidthEm = vertical ? widthEm : size;
                const childHeightEm = vertical ? size : heightEm;
                const position: CSSProperties = vertical
                    ? {position: 'absolute', left: 0, top: `${offset}em`}
                    : {position: 'absolute', top: 0, left: `${offset}em`};
                offset += size;

                return (
                    <div key={childIndex} style={{...centred, ...position}}>
                        <MeasuredNodeView
                            measured={child}
                            widthEm={childWidthEm}
                            heightEm={childHeightEm}
                            parentOperator={node.operator}
                            index={childIndex}
                        />
                    </div>
                );
            })}
        </div>
    );
}

/** Dựng hình chữ từ chuỗi mô tả cấu tạo, dùng kích thước cấu tạo thật trong cơ sở dữ liệu. */
function CompositionPreview({expression, sizeEm = 6, substitutions}: {
    expression: string | null | undefined;
    sizeEm?: number;
    /** Xâu IDS của cấu tạo con -> chữ đã có trong dữ liệu, dùng để hiển thị thay thế. */
    substitutions?: Map<string, string>;
}): JSX.Element {
    const [structures, setStructures] = useState<Structure[]>([]);

    // Nạp dữ liệu cấu tạo một lần
    useEffect(() => {
        let cancelled = false;

        StructureService.findAll()
            .then(list => {
                if (!cancelled) {
                    setStructures((list ?? []).filter((item): item is Structure => item != null));
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setStructures([]);
                }
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const structureIndex = useMemo(() => buildStructureIndex(structures), [structures]);
    // Cấu tạo con nào đã có chữ tương ứng thì dùng luôn chữ đó
    const tree = useMemo(
        () => applySubstitutions(parseComposition(expression), substitutions),
        [expression, substitutions]
    );
    const measured = useMemo(
        () => measureComposition(tree, structureIndex),
        [tree, structureIndex]
    );

    if (!measured) {
        return (
            <div
                style={{
                    ...centred,
                    width: `${sizeEm}em`,
                    height: `${sizeEm}em`,
                    padding: 'var(--lumo-space-xs)',
                    border: '1px dashed var(--lumo-contrast-20pct)',
                    borderRadius: 'var(--lumo-border-radius-m)',
                    color: 'var(--lumo-secondary-text-color)',
                    textAlign: 'center',
                }}
            >
                <span
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.25em',
                        fontSize: 'var(--lumo-font-size-xs)',
                        lineHeight: 1.2,
                    }}
                >
                    <span style={{fontSize: '1.4em'}}>⿰</span>
                    <span>Chưa có cấu tạo</span>
                </span>
            </div>
        );
    }

    // Luôn gói trọn cấu tạo trong một ô vuông: khung gốc là hình vuông sizeEm x sizeEm,
    // các bộ con chia trọn khung này nên luôn bám sát lề (không giữ kích thước gốc).
    // Ưu tiên DrawStructureTree: bộ dựng chữ của entityUtils lo phần đo kích thước
    // (aggregateStructureTreeWidthHeight) và căn chỉnh glyph (GlyphAdjustment).
    const tokens = toStructureTokens(tree, structureIndex);

    return (
        <div
            style={{
                display: 'inline-flex',
                padding: 'var(--lumo-space-s)',
                background: 'var(--lumo-contrast-5pct)',
                borderRadius: 'var(--lumo-border-radius-m)',
            }}
        >
            <div style={{...centred, width: `${sizeEm}em`, height: `${sizeEm}em`}}>
                {tokens ? (
                    // DrawStructureTree vẽ trong khung 1em, đổi font-size để phóng to
                    <div style={{fontSize: `${sizeEm}em`, lineHeight: 1}}>
                        <DrawStructureTree input={tokens} fontSize={[1, 1]} key={tokens.join(',')}/>
                    </div>
                ) : (
                    <MeasuredNodeView measured={measured} widthEm={sizeEm} heightEm={sizeEm}/>
                )}
            </div>
        </div>
    );
}
