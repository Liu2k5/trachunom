'use client';

import { useState } from 'react';
import {
    CONTENT_WIDTH_OPTIONS,
    FONT_SIZE_OPTIONS,
    setContentWidth,
    setFontSize,
} from '@/lib/appearance';
import type { ContentWidth, FontSize } from '@/lib/appearance';

/**
 * Hai ô chọn trên thanh trên: cỡ chữ (Nhỏ / Tiêu chuẩn / Lớn) và chiều rộng
 * vùng nội dung (Tiêu chuẩn / Rộng). Lựa chọn được lưu vào cookie nên giữ
 * nguyên khi chuyển trang hay tải lại.
 */
export default function AppearanceControls({
    fontSize,
    contentWidth,
}: {
    fontSize: FontSize;
    contentWidth: ContentWidth;
}) {
    const [size, setSize] = useState<FontSize>(fontSize);
    const [width, setWidth] = useState<ContentWidth>(contentWidth);

    return (
        <div className="d-flex align-items-center gap-2">
            <label className="d-flex align-items-center gap-1 mb-0 small text-secondary">
                Chữ
                <select
                    className="form-select form-select-sm w-auto"
                    value={size}
                    title="Cỡ chữ của trang"
                    onChange={event => {
                        const next = event.target.value as FontSize;
                        setSize(next);
                        setFontSize(next);
                    }}
                >
                    {FONT_SIZE_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="d-flex align-items-center gap-1 mb-0 small text-secondary">
                Chiều rộng
                <select
                    className="form-select form-select-sm w-auto"
                    value={width}
                    title="Chiều rộng vùng nội dung"
                    onChange={event => {
                        const next = event.target.value as ContentWidth;
                        setWidth(next);
                        setContentWidth(next);
                    }}
                >
                    {CONTENT_WIDTH_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
        </div>
    );
}
