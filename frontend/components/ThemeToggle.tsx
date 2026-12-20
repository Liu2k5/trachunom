'use client';

import { useEffect, useState } from 'react';
import { getTheme, setTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import { useI18n } from '@/components/I18nProvider';

/** Nút chuyển giao diện sáng / tối. */
export default function ThemeToggle({ initialTheme = 'light' }: { initialTheme?: Theme }) {
    const [theme, setCurrent] = useState<Theme>(initialTheme);
    const { t } = useI18n();

    useEffect(() => {
        setCurrent(getTheme());
    }, []);

    const toggle = () => {
        const next: Theme = theme === 'dark' ? 'light' : 'dark';
        setCurrent(next);
        setTheme(next);
    };

    const dark = theme === 'dark';
    return (
        <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={toggle}
            title={dark ? t('theme.toLight') : t('theme.toDark')}
            aria-label={dark ? t('theme.toLight') : t('theme.toDark')}
        >
            {dark ? '☀' : '☾'}
        </button>
    );
}
