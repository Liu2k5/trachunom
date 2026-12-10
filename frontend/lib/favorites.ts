/**
 * Danh sách mục từ đã đánh dấu (sao), lưu trong localStorage của trình duyệt.
 * Chỉ dùng ở client — trang chủ và trang chi tiết đọc lại sau khi thuỷ hoá.
 */

export type FavoriteEntity = {
    id: number;
    /** Nhãn hiển thị (thường là cách đọc quốc ngữ). */
    label?: string;
    /** Chữ Hán Nôm của mục từ. */
    hnom?: string;
    /** Thời điểm đánh dấu (ms) — dùng để sắp xếp mục mới nhất lên đầu. */
    savedAt: number;
};

const STORAGE_KEY = 'trachunom:favorites';

/** Sự kiện phát ra khi danh sách thay đổi (trong cùng tab). */
export const FAVORITES_CHANGED = 'appFavoritesChanged';

function canUseStorage(): boolean {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/** Đọc toàn bộ mục từ đã đánh dấu (mới nhất trước). */
export function readFavorites(): FavoriteEntity[] {
    if (!canUseStorage()) {
        return [];
    }
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return [];
        }
        const parsed = JSON.parse(raw) as FavoriteEntity[];
        return (parsed ?? [])
            .filter(item => item != null && Number.isFinite(item.id))
            .sort((left, right) => (right.savedAt ?? 0) - (left.savedAt ?? 0));
    } catch {
        return [];
    }
}

function writeFavorites(items: FavoriteEntity[]) {
    if (!canUseStorage()) {
        return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(FAVORITES_CHANGED));
}

/** Mục từ này đã được đánh dấu chưa. */
export function isFavorite(id: number): boolean {
    return readFavorites().some(item => item.id === id);
}

/** Thêm hoặc bỏ đánh dấu; trả về trạng thái sau khi đổi. */
export function toggleFavorite(entity: { id: number; label?: string; hnom?: string }): boolean {
    const current = readFavorites();
    const exists = current.some(item => item.id === entity.id);
    if (exists) {
        writeFavorites(current.filter(item => item.id !== entity.id));
        return false;
    }
    writeFavorites([
        { id: entity.id, label: entity.label, hnom: entity.hnom, savedAt: Date.now() },
        ...current,
    ]);
    return true;
}

/** Bỏ một mục khỏi danh sách đánh dấu. */
export function removeFavorite(id: number) {
    writeFavorites(readFavorites().filter(item => item.id !== id));
}
