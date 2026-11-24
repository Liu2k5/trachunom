'use client';

import Link from 'next/link';
import GlyphContent from '@/components/GlyphContent';

export type NomGlyphSize = 'sm' | 'md' | 'lg';

/**
 * Hiển thị một chữ Hán Nôm kèm chú thích âm đọc quốc ngữ ở phía trên.
 * Tương đương component `HnomQngu` của bản Vaadin cũ:
 * - âm đọc nhỏ, co ngang 0.5, nằm ngay trên chữ;
 * - chữ chưa ghi nhận (attested = false) hiển thị màu xám;
 * - có thể bọc liên kết tới trang mục từ.
 *
 * Chữ không hiển thị được (chưa có mã Unicode, hoặc font của người dùng không có
 * ở mức CJK đang chọn) được vẽ lại từ cấu tạo thay vì hiện chuỗi mô tả.
 */
export default function NomGlyph({
    hnom,
    qngu,
    attested = true,
    href,
    title,
    size = 'md',
    structureId,
}: {
    hnom?: string;
    qngu?: string;
    attested?: boolean;
    href?: string;
    title?: string;
    size?: NomGlyphSize;
    /** Cấu tạo của chữ, dùng để vẽ hình khi chữ không hiển thị được. */
    structureId?: number;
}) {
    const glyph = (
        <span
            className={`nom-glyph nom-glyph--${size}${attested ? '' : ' nom-glyph--unattested'}`}
            title={title}
        >
            <span className="nom-glyph__qngu">{qngu ?? '\u00a0'}</span>
            <span className="nom-glyph__hnom">
                <GlyphContent hnom={hnom} structureId={structureId} />
            </span>
        </span>
    );

    if (!href) {
        return glyph;
    }

    return (
        <Link href={href} className="nom-glyph-link">
            {glyph}
        </Link>
    );
}
