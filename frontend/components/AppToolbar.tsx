'use client';

import { useState } from 'react';
import AppearanceControls from '@/components/AppearanceControls';
import DisplayTroubleshooter from '@/components/DisplayTroubleshooter';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import ThemeToggle from '@/components/ThemeToggle';
import { useI18n } from '@/components/I18nProvider';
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
    const { t } = useI18n();

    return (
        <div className="d-flex flex-wrap align-items-center gap-2">
            <LanguageSwitcher />
            <AppearanceControls fontSize={fontSize} contentWidth={contentWidth} />
            <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                title={t('toolbar.troubleshootTitle')}
                onClick={() => setTroubleshooterOpen(true)}
            >
                {t('toolbar.troubleshootButton')}
            </button>
            <ThemeToggle initialTheme={theme} />
            {troubleshooterOpen && <DisplayTroubleshooter onClose={() => setTroubleshooterOpen(false)} />}
        </div>
    );
}
