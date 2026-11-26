'use client';

import { useEffect, useState } from 'react';
import DrawStructureTree from '@/components/DrawStructureTree';
import { CJK_EXT_CHANGED, getCjkLevel } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';
import { idsNodeToString, normalizeIdsComponents, parseIdsTree } from '@/lib/ids';
import type { IdsSize } from '@/lib/ids';
import {
    applyShapeSizes,
    applyShapeSubstitutions,
    collectShapeSubIds,
    isDisplayable,
    metricsSizeOf,
    shapeFromIds,
} from '@/lib/shape';
import type { ShapeNodeData } from '@/lib/shape';
import { adjustShapeTree } from '@/lib/structureAdjust';
import type { CompositionMatch, StructureNode } from '@/lib/types';

type ShapePayload = {
    ids?: string;
    character?: string | null;
    operator?: string | null;
    tree?: StructureNode | null;
};

/** Số cấu tạo con tối đa tra chữ thay thế trong một chữ. */
const MAX_SUBSTITUTION_LOOKUPS = 12;

/** Hình chữ đã dựng (chưa thay thế), dùng lại cho các chỗ hiển thị cùng một chữ. */
const shapeCache = new Map<number, ShapeNodeData | null>();
/** Chữ thay thế theo xâu IDS của cấu tạo con (null = không có chữ hiển thị được). */
const substituteCache = new Map<string, SubstituteInfo>();

/** Kết quả tra một xâu IDS: chữ hiển thị được và/hoặc kích thước đã biết. */
type SubstituteInfo = {
    character: string | null;
    size?: IdsSize;
};

/** Kết quả tra cho toàn bộ các cấu tạo con của một chữ. */
type SubstitutionInfo = {
    characters: Map<string, string>;
    sizes: Map<string, IdsSize>;
};

/** Khóa cache phụ thuộc cả mức CJK: đổi mức hiển thị thì phải chọn lại chữ thay thế. */
function substituteCacheKey(ids: string, level?: CjkExtLevel): string {
    return `${level ?? 'any'}|${ids}`;
}

/** Ưu tiên xâu IDS (dạng chuẩn), chỉ dùng cây cấu tạo khi chữ chưa có IDS. */
function toShape(payload: ShapePayload | null): ShapeNodeData | null {
    if (!payload) {
        return null;
    }
    const fromIds = shapeFromIds(payload.ids);
    if (fromIds) {
        return fromIds;
    }
    return payload.tree ?? null;
}

/**
 * Chữ có thật trong dữ liệu cho một cấu tạo con, kèm kích thước của chữ đó nếu
 * bảng `structureMetrics` có đủ width và height.
 */
async function findSubstitute(ids: string, level?: CjkExtLevel): Promise<SubstituteInfo> {
    const cacheKey = substituteCacheKey(ids, level);
    const cached = substituteCache.get(cacheKey);
    if (cached) {
        return cached;
    }

    let info: SubstituteInfo = { character: null };
    try {
        const response = await fetch(`/api/compositions?ids=${encodeURIComponent(ids)}&limit=8`);
        if (response.ok) {
            const matches = (await response.json()) as CompositionMatch[];
            for (const match of matches ?? []) {
                if (match == null || !match.character || match.exact !== true) {
                    continue;
                }
                // Kích thước: lấy từ chữ khớp đúng xâu đã có trong bảng metrics
                if (info.size == null) {
                    info.size = metricsSizeOf(match.character);
                }
                // Chữ thay thế: phải hiển thị được ở mức CJK hiện tại
                if (info.character == null && isDisplayable(match.character, level)) {
                    info.character = match.character;
                }
            }
        }
    } catch {
        info = { character: null };
    }

    substituteCache.set(cacheKey, info);
    return info;
}

/** Số tầng tách IDS tối đa khi tìm chữ thay thế. */
const MAX_SUBSTITUTION_DEPTH = 4;

/**
 * Tra một xâu IDS: ghi lại chữ thay thế (nếu hiển thị được) và kích thước đã
 * biết của cấu tạo đó. Nếu cả hai đều không có thì tách các thành phần con
 * thành từng xâu và đệ quy tiếp.
 */
async function resolveSubstitutes(
    ids: string,
    level: CjkExtLevel | undefined,
    characters: Map<string, string>,
    sizes: Map<string, IdsSize>,
    depth = 0,
): Promise<void> {
    if (depth > MAX_SUBSTITUTION_DEPTH || !ids) {
        return;
    }

    const info = await findSubstitute(ids, level);
    if (info.size) {
        sizes.set(ids, info.size);
    }
    if (info.character) {
        characters.set(ids, info.character);
    }
    // Đã có chữ hiển thị được và biết kích thước: không cần chia nhỏ thêm
    if (info.character && info.size) {
        return;
    }

    const tree = parseIdsTree(normalizeIdsComponents(ids));
    if (!tree || tree.kind !== 'operator') {
        return;
    }

    for (const child of tree.children) {
        if (child.kind !== 'operator') {
            // Bộ lá là một ký tự đơn: font đã quyết định hiển thị được hay không
            continue;
        }
        await resolveSubstitutes(idsNodeToString(child), level, characters, sizes, depth + 1);
    }
}

/** Tra chữ thay thế và kích thước cho từng cấu tạo con của một chữ. */
async function loadSubstitutions(
    shape: ShapeNodeData,
    level?: CjkExtLevel,
): Promise<SubstitutionInfo | undefined> {
    const ids = Array.from(new Set(collectShapeSubIds(shape))).slice(0, MAX_SUBSTITUTION_LOOKUPS);
    if (ids.length === 0) {
        return undefined;
    }

    const characters = new Map<string, string>();
    const sizes = new Map<string, IdsSize>();
    for (const id of ids) {
        await resolveSubstitutes(id, level, characters, sizes);
    }
    return characters.size > 0 || sizes.size > 0 ? { characters, sizes } : undefined;
}

/**
 * Vẽ hình chữ từ cấu tạo của nó. Dùng khi dữ liệu không có ký tự thật
 * (ví dụ chữ được ghép từ nhiều bộ mà chưa có mã Unicode) nên không thể
 * hiển thị bằng một glyph.
 *
 * Các cấu tạo con đã có chữ trong dữ liệu được thay bằng chính chữ đó
 * (giống `SubstitutedGlyph` bản cũ), phần còn lại do `DrawStructureTree` vẽ.
 */
export default function GlyphShape({
    structureId,
    ids,
    sizeEm = 1.05,
}: {
    structureId?: number;
    /** Xâu IDS của chữ, dùng khi không có id cấu tạo (ví dụ từng chữ trong từ ghép). */
    ids?: string;
    sizeEm?: number;
}) {
    const [shape, setShape] = useState<ShapeNodeData | null | undefined>(() => {
        if (ids) {
            return shapeFromIds(ids);
        }
        return structureId != null ? shapeCache.get(structureId) : null;
    });
    const [substitutionInfo, setSubstitutionInfo] = useState<SubstitutionInfo | undefined>(undefined);
    // Mức CJK đọc ở client để không lệch khi thuỷ hoá (mặc định là mức cao nhất)
    const [level, setLevel] = useState<CjkExtLevel | undefined>(undefined);

    useEffect(() => {
        const sync = () => setLevel(getCjkLevel());
        sync();
        window.addEventListener(CJK_EXT_CHANGED, sync);
        return () => window.removeEventListener(CJK_EXT_CHANGED, sync);
    }, []);

    useEffect(() => {
        if (ids) {
            setShape(shapeFromIds(ids));
            return;
        }
        if (structureId == null) {
            setShape(null);
            return;
        }
        if (shapeCache.has(structureId)) {
            setShape(shapeCache.get(structureId) ?? null);
            return;
        }

        let cancelled = false;
        fetch(`/api/shape/${structureId}`)
            .then(response => (response.ok ? (response.json() as Promise<ShapePayload>) : null))
            .then(payload => {
                const value = toShape(payload);
                shapeCache.set(structureId, value);
                if (!cancelled) {
                    setShape(value);
                }
            })
            .catch(() => {
                shapeCache.set(structureId, null);
                if (!cancelled) {
                    setShape(null);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [structureId, ids]);

    useEffect(() => {
        if (!shape) {
            setSubstitutionInfo(undefined);
            return;
        }
        let cancelled = false;
        // Tái cấu trúc trước (như adjustStructureTree bản cũ) rồi mới tìm chữ thay thế
        const adjusted = adjustShapeTree(shape);
        loadSubstitutions(adjusted, level)
            .then(value => {
                if (!cancelled) {
                    setSubstitutionInfo(value);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setSubstitutionInfo(undefined);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [shape, level]);

    if (shape === undefined) {
        // Đang tải: giữ chỗ để bố cục không nhảy
        return <span className="nom-shape__pending" aria-hidden="true">&nbsp;</span>;
    }
    if (!shape) {
        return <span className="nom-shape__missing">—</span>;
    }

    // Gán kích thước theo xâu IDS trước, rồi mới thay các cấu tạo con đã có chữ
    const sizedShape = applyShapeSizes(adjustShapeTree(shape), substitutionInfo?.sizes);

    return (
        <DrawStructureTree
            shape={applyShapeSubstitutions(sizedShape, substitutionInfo?.characters, substitutionInfo?.sizes)}
            sizeEm={sizeEm}
            level={level}
        />
    );
}
