'use client';

import { useEffect, useState } from 'react';
import { GlyphAdjustment, findAdjustment } from '@/components/GlyphAdjustment';
import GlyphShape from '@/components/GlyphShape';
import { CJK_EXT_CHANGED, getCjkLevel, inSupportedCjkRange } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';

/** Chữ được ghép từ nhiều bộ chứ không phải một ký tự thật, ví dụ "[逐什]". */
export function isCompositePlaceholder(hnom?: string): boolean {
    return /^\s*\[.*\]\s*$/.test(hnom ?? '');
}

/** Xâu IDS của từng chữ, tra một lần rồi dùng lại cho mọi chỗ hiển thị. */
const idsCache = new Map<number, string | null>();
const idsPending = new Map<number, Promise<string | null>>();

/** Tra xâu IDS của một chữ (null = dữ liệu không có cấu tạo cho chữ này). */
function loadIds(codepoint: number): Promise<string | null> {
    const cached = idsCache.get(codepoint);
    if (cached !== undefined) {
        return Promise.resolve(cached);
    }
    const pending = idsPending.get(codepoint);
    if (pending) {
        return pending;
    }

    const request = fetch(`/api/characters?unicodes=${codepoint}`)
        .then(response => (response.ok ? (response.json() as Promise<{ ids?: string }[]>) : []))
        .then(list => list?.[0]?.ids?.trim() || null)
        .catch(() => null)
        .then(value => {
            idsCache.set(codepoint, value);
            idsPending.delete(codepoint);
            return value;
        });
    idsPending.set(codepoint, request);
    return request;
}

/**
 * Một ký tự trong chuỗi: hiện thẳng nếu mức CJK đang chọn thấy được, ngược lại
 * vẽ lại từ cấu tạo — nhờ vậy từ ghép (nhiều chữ) cũng theo đúng tuỳ chọn hiển thị.
 * Bản thân hình vẽ cũng đệ quy tiếp: bộ lá nào vẫn ngoài mức sẽ được mở rộng
 * thành cấu tạo của chính nó trong `DrawStructureTree`.
 *
 * Nếu bảng điều chỉnh có dòng dành cho chữ đứng riêng (`structureType` rỗng) thì
 * áp dụng luôn ở đây, không bắt buộc chữ phải nằm trong một cấu tạo đầy đủ.
 */
function CharacterGlyph({
    character,
    structureId,
    level,
    sizeEm = 1,
}: {
    character: string;
    structureId?: number;
    level?: CjkExtLevel;
    sizeEm?: number;
}) {
    const codepoint = character.codePointAt(0);
    const needsShape = level != null && codepoint != null && !inSupportedCjkRange(codepoint, level);
    const [ids, setIds] = useState<string | null>(null);

    useEffect(() => {
        if (!needsShape || structureId != null || codepoint == null) {
            return;
        }
        let cancelled = false;
        loadIds(codepoint).then(value => {
            if (!cancelled) {
                setIds(value);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [needsShape, structureId, codepoint]);

    // Chữ đứng riêng có dòng điều chỉnh dành riêng (structureType rỗng): áp dụng
    // ngay, kể cả khi chữ không hiển thị được mà dòng đó có chữ thay thế phù hợp
    if (findAdjustment(character, '', -1, level)) {
        return (
            <GlyphAdjustment
                character={character}
                structureType=""
                index={-1}
                fontSize={[1, 1]}
                level={level}
                standalone
            />
        );
    }
    if (!needsShape) {
        return <>{character}</>;
    }
    if (structureId != null) {
        return <GlyphShape structureId={structureId} sizeEm={sizeEm} />;
    }
    if (ids) {
        return <GlyphShape ids={ids} sizeEm={sizeEm} />;
    }
    return <>{character}</>;
}

/**
 * Nội dung hình chữ: vẽ glyph nếu chữ hiển thị được, còn lại vẽ từ cấu tạo.
 * Dùng chung cho `NomGlyph` và các ô thông tin của trang mục từ.
 */
export default function GlyphContent({
    hnom,
    structureId,
}: {
    hnom?: string;
    structureId?: number;
}) {
    // Mức CJK đọc ở client để không lệch khi thuỷ hoá (mặc định là mức cao nhất)
    const [level, setLevel] = useState<CjkExtLevel | undefined>(undefined);

    useEffect(() => {
        const sync = () => setLevel(getCjkLevel());
        sync();
        window.addEventListener(CJK_EXT_CHANGED, sync);
        return () => window.removeEventListener(CJK_EXT_CHANGED, sync);
    }, []);

    if (isCompositePlaceholder(hnom)) {
        return structureId != null ? <GlyphShape structureId={structureId} /> : <span className="nom-shape__missing">—</span>;
    }

    const characters = Array.from(hnom ?? '');
    if (characters.length === 0) {
        return <>{'\u00a0'}</>;
    }
    // Từ ghép: xét từng chữ một, chữ nào ngoài mức CJK đã chọn thì vẽ từ cấu tạo
    if (characters.length > 1) {
        return (
            <>
                {characters.map((character, index) => (
                    <CharacterGlyph key={`${character}-${index}`} character={character} level={level} />
                ))}
            </>
        );
    }
    return <CharacterGlyph character={characters[0]} structureId={structureId} level={level} />;
}

