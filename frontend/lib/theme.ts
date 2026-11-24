/** Giao diện sáng/tối, lưu trong cookie `theme` (giống bản Vaadin cũ). */

export const THEME_COOKIE = 'theme';
/** Sự kiện phát ra khi người dùng đổi giao diện. */
export const THEME_CHANGED = 'appThemeChanged';

export type Theme = 'light' | 'dark';

export function isTheme(value: string | undefined | null): value is Theme {
    return value === 'light' || value === 'dark';
}

/** Đọc cookie giao diện ở client. */
export function getTheme(): Theme {
    if (typeof document === 'undefined') {
        return 'light';
    }
    const match = document.cookie
        .split(';')
        .map(part => part.trim())
        .find(part => part.startsWith(`${THEME_COOKIE}=`));
    const value = match?.slice(THEME_COOKIE.length + 1).trim();
    return isTheme(value) ? value : 'light';
}

/** Áp dụng giao diện cho thẻ <html> (Bootstrap dùng data-bs-theme). */
export function applyTheme(theme: Theme) {
    if (typeof document === 'undefined') {
        return;
    }
    document.documentElement.setAttribute('data-bs-theme', theme);
}

/** Lưu lựa chọn giao diện rồi áp dụng ngay. */
export function setTheme(theme: Theme) {
    if (typeof document === 'undefined') {
        return;
    }
    document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; SameSite=Lax`;
    applyTheme(theme);
    window.dispatchEvent(new Event(THEME_CHANGED));
}
