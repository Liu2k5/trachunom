'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FAVORITES_CHANGED, readFavorites, removeFavorite } from '@/lib/favorites';
import type { FavoriteEntity } from '@/lib/favorites';
import { useI18n } from '@/components/I18nProvider';

/**
 * Danh sách mục từ đã đánh dấu ở cột phải trang chủ (thay cho mục lục).
 * Dữ liệu nằm trong localStorage nên chỉ đọc được sau khi trang đã thuỷ hoá.
 */
export default function FavoriteList() {
    const [items, setItems] = useState<FavoriteEntity[] | undefined>(undefined);
    const { t } = useI18n();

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
            <div className="card-header py-2 fw-semibold">{t('fav.title')}</div>
            {items == null ? (
                <div className="card-body py-2 small text-secondary">{t('fav.loading')}</div>
            ) : items.length === 0 ? (
                <div className="card-body py-2 small text-secondary mb-0">
                    {t('fav.emptyPrefix')}
                    <strong>{t('fav.emptyStrong')}</strong> <span aria-hidden="true">☆</span>{' '}
                    {t('fav.emptySuffix')}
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
                                title={item.label ?? t('fav.itemTitle', { id: item.id })}
                            >
                                {item.hnom ? (
                                    <span className="nom-char-medium me-1">{item.hnom}</span>
                                ) : null}
                                <span>{item.label ?? `#${item.id}`}</span>
                            </Link>
                            <button
                                type="button"
                                className="btn btn-sm btn-link text-secondary p-0"
                                title={t('fav.removeTitle')}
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
