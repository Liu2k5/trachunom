'use client';

import { useEffect, useState } from 'react';
import { getTheme, setTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';

/** Nút chuyển giao diện sáng / tối. */
export default function ThemeToggle({ initialTheme = 'light' }: { initialTheme?: Theme }) {
    const [theme, setCurrent] = useState<Theme>(initialTheme);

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
            title={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            aria-label={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        >
            {dark ? '☀' : '☾'}
        </button>
    );
}
