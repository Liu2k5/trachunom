'use client';

import { useEffect, useState } from 'react';
import { FAVORITES_CHANGED, isFavorite, toggleFavorite } from '@/lib/favorites';
import { useI18n } from '@/components/I18nProvider';

/**
 * Nút đánh dấu sao một mục từ: bấm để thêm/bỏ khỏi danh sách hiển thị ở trang chủ.
 */
export default function FavoriteButton({
    id,
    label,
    hnom,
}: {
    id: number;
    label?: string;
    hnom?: string;
}) {
    const [starred, setStarred] = useState(false);
    const { t } = useI18n();

    useEffect(() => {
        const sync = () => setStarred(isFavorite(id));
        sync();
        window.addEventListener(FAVORITES_CHANGED, sync);
        return () => window.removeEventListener(FAVORITES_CHANGED, sync);
    }, [id]);

    return (
        <button
            type="button"
            className={`btn btn-sm ${starred ? 'btn-warning' : 'btn-outline-secondary'} ms-2 align-middle`}
            title={starred ? t('fav.unstarTitle') : t('fav.starTitle')}
            aria-pressed={starred}
            onClick={() => setStarred(toggleFavorite({ id, label, hnom }))}
        >
            <span aria-hidden="true">{starred ? '★' : '☆'}</span>{' '}
            <span className="small">{starred ? t('fav.starred') : t('fav.star')}</span>
        </button>
    );
}
