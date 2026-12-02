'use client';

import { useState } from 'react';
import AppearanceControls from '@/components/AppearanceControls';
import DisplayTroubleshooter from '@/components/DisplayTroubleshooter';
import ThemeToggle from '@/components/ThemeToggle';
import type { ContentWidth, FontSize } from '@/lib/appearance';
import type { Theme } from '@/lib/theme';

/** Cụm nút trên thanh điều hướng: cỡ chữ, chiều rộng, kiểm tra hiển thị chữ và đổi giao diện. */
export default function AppToolbar({
    theme,
    fontSize,
    contentWidth,
}: {
    theme: Theme;
    fontSize: FontSize;
    contentWidth: ContentWidth;
}) {
    const [troubleshooterOpen, setTroubleshooterOpen] = useState(false);

    return (
        <div className="d-flex flex-wrap align-items-center gap-2">
            <AppearanceControls fontSize={fontSize} contentWidth={contentWidth} />
            <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                title="Kiểm tra khả năng hiển thị chữ Hán của trình duyệt"
                onClick={() => setTroubleshooterOpen(true)}
            >
                空𧡊字？
            </button>
            <ThemeToggle initialTheme={theme} />
            {troubleshooterOpen && <DisplayTroubleshooter onClose={() => setTroubleshooterOpen(false)} />}
        </div>
    );
}
