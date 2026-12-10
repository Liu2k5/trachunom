'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FAVORITES_CHANGED, readFavorites, removeFavorite } from '@/lib/favorites';
import type { FavoriteEntity } from '@/lib/favorites';

/**
 * Danh sách mục từ đã đánh dấu ở cột phải trang chủ (thay cho mục lục).
 * Dữ liệu nằm trong localStorage nên chỉ đọc được sau khi trang đã thuỷ hoá.
 */
export default function FavoriteList() {
    const [items, setItems] = useState<FavoriteEntity[] | undefined>(undefined);

    useEffect(() => {
        const sync = () => setItems(readFavorites());
        sync();
        window.addEventListener(FAVORITES_CHANGED, sync);
        window.addEventListener('storage', sync);
        return () => {
            window.removeEventListener(FAVORITES_CHANGED, sync);
            window.removeEventListener('storage', sync);
        };
    }, []);

    return (
        <div className="card">
            <div className="card-header py-2 fw-semibold">Mục từ đã đánh dấu</div>
            {items == null ? (
                <div className="card-body py-2 small text-secondary">Đang tải…</div>
            ) : items.length === 0 ? (
                <div className="card-body py-2 small text-secondary mb-0">
                    Chưa <strong>Đánh dấu</strong> <span aria-hidden="true">☆</span>{' '}
                    mục từ nào.
                </div>
            ) : (
                <ul className="list-group list-group-flush small">
                    {items.map(item => (
                        <li
                            key={item.id}
                            className="list-group-item d-flex align-items-center gap-2 py-1"
                        >
                            <Link
                                className="flex-grow-1 text-decoration-none text-reset"
                                href={`/entity/${item.id}`}
                                title={item.label ?? `Mục từ #${item.id}`}
                            >
                                {item.hnom ? (
                                    <span className="nom-char-medium me-1">{item.hnom}</span>
                                ) : null}
                                <span>{item.label ?? `#${item.id}`}</span>
                            </Link>
                            <button
                                type="button"
                                className="btn btn-sm btn-link text-secondary p-0"
                                title="Bỏ đánh dấu"
                                onClick={() => removeFavorite(item.id)}
                            >
                                ✕
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
