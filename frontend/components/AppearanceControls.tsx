'use client';

import { useState } from 'react';
import {
    CONTENT_WIDTH_OPTIONS,
    FONT_SIZE_OPTIONS,
    setContentWidth,
    setFontSize,
} from '@/lib/appearance';
import type { ContentWidth, FontSize } from '@/lib/appearance';
import { useI18n } from '@/components/I18nProvider';
import type { TranslationKey } from '@/lib/i18n';

const FONT_SIZE_LABEL_KEYS: Record<FontSize, TranslationKey> = {
    small: 'appearance.small',
    normal: 'appearance.normal',
    large: 'appearance.large',
};

const CONTENT_WIDTH_LABEL_KEYS: Record<ContentWidth, TranslationKey> = {
    normal: 'appearance.normal',
    wide: 'appearance.wide',
};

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
    const { t } = useI18n();

    return (
        <div className="d-flex flex-wrap align-items-center gap-2">
            <label className="d-flex align-items-center gap-1 mb-0 small text-secondary">
                {t('appearance.fontSize')}
                <select
                    className="form-select form-select-sm w-auto"
                    value={size}
                    title={t('appearance.fontSizeTitle')}
                    onChange={event => {
                        const next = event.target.value as FontSize;
                        setSize(next);
                        setFontSize(next);
                    }}
                >
                    {FONT_SIZE_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>
                            {t(FONT_SIZE_LABEL_KEYS[option.value])}
                        </option>
                    ))}
                </select>
            </label>
            <label className="d-flex align-items-center gap-1 mb-0 small text-secondary">
                {t('appearance.width')}
                <select
                    className="form-select form-select-sm w-auto"
                    value={width}
                    title={t('appearance.widthTitle')}
                    onChange={event => {
                        const next = event.target.value as ContentWidth;
                        setWidth(next);
                        setContentWidth(next);
                    }}
                >
                    {CONTENT_WIDTH_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>
                            {t(CONTENT_WIDTH_LABEL_KEYS[option.value])}
                        </option>
                    ))}
                </select>
            </label>
        </div>
    );
}
