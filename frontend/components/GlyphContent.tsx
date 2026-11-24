'use client';

import { useEffect, useState } from 'react';
import GlyphShape from '@/components/GlyphShape';
import { CJK_EXT_CHANGED, getCjkLevel, inSupportedCjkRange } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';

/** Chữ được ghép từ nhiều bộ chứ không phải một ký tự thật, ví dụ "[逐什]". */
export function isCompositePlaceholder(hnom?: string): boolean {
    return /^\s*\[.*\]\s*$/.test(hnom ?? '');
}

/** Chuỗi chỉ gồm đúng một ký tự. */
function isSingleCharacter(value?: string): boolean {
    return !!value && Array.from(value).length === 1;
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

    const composite = isCompositePlaceholder(hnom);
    const codepoint = hnom?.codePointAt(0);
    const undisplayable =
        !composite &&
        isSingleCharacter(hnom) &&
        level != null &&
        codepoint != null &&
        !inSupportedCjkRange(codepoint, level);

    if (composite) {
        return structureId != null ? <GlyphShape structureId={structureId} /> : <span className="nom-shape__missing">—</span>;
    }
    if (undisplayable && structureId != null) {
        return <GlyphShape structureId={structureId} />;
    }
    return <>{hnom || '\u00a0'}</>;
}
