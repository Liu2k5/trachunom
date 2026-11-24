'use client';

import { useState } from 'react';
import DisplayTroubleshooter from '@/components/DisplayTroubleshooter';
import ThemeToggle from '@/components/ThemeToggle';
import type { Theme } from '@/lib/theme';

/** Cụm nút trên thanh điều hướng: kiểm tra hiển thị chữ và đổi giao diện sáng/tối. */
export default function AppToolbar({ theme }: { theme: Theme }) {
    const [troubleshooterOpen, setTroubleshooterOpen] = useState(false);

    return (
        <div className="d-flex align-items-center gap-2">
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
