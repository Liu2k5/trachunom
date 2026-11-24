import {useEffect, useState} from 'react';
import Cookie from 'js-cookie';

export type {ThemePreference, ResolvedTheme};
export {
    getThemePreference,
    resolveTheme,
    applyThemePreference,
    initTheme,
    useTheme,
    DARK_THEME_EVENT
};

/** Lựa chọn giao diện: theo hệ điều hành, hoặc cố định sáng/tối. */
type ThemePreference = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

const THEME_COOKIE = 'theme';
/** Phát ra mỗi khi giao diện sáng/tối thực tế thay đổi (đổi lựa chọn hoặc đổi cài đặt hệ thống). */
const DARK_THEME_EVENT = 'appThemeChanged';

const isThemePreference = (value: string | undefined): value is ThemePreference =>
    value === 'light' || value === 'dark' || value === 'system';

const systemPrefersDark = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;

const getThemePreference = (): ThemePreference => {
    const stored = Cookie.get(THEME_COOKIE);
    return isThemePreference(stored) ? stored : 'system';
};

const resolveTheme = (preference: ThemePreference = getThemePreference()): ResolvedTheme => {
    if (preference === 'system') {
        return systemPrefersDark() ? 'dark' : 'light';
    }
    return preference;
};

/**
 * Gán thuộc tính `theme="dark"` lên thẻ <html> — đây là cách Lumo (và styles.css của
 * theme trachunom) chuyển sang bảng màu tối.
 */
const applyResolvedTheme = (resolved: ResolvedTheme) => {
    const root = document.documentElement;
    if (resolved === 'dark') {
        root.setAttribute('theme', 'dark');
    } else {
        root.removeAttribute('theme');
    }
};

const applyThemePreference = (preference: ThemePreference) => {
    if (preference === 'system') {
        Cookie.remove(THEME_COOKIE, {path: '/'});
    } else {
        Cookie.set(THEME_COOKIE, preference, {expires: 365, path: '/'});
    }
    applyResolvedTheme(resolveTheme(preference));
    window.dispatchEvent(new Event(DARK_THEME_EVENT));
};

/** Gọi một lần lúc ứng dụng khởi động để áp dụng giao diện đã lưu. */
const initTheme = () => {
    applyResolvedTheme(resolveTheme());
    // Khi đang ở chế độ "theo hệ thống", đổi cài đặt sáng/tối của HĐH cũng đổi giao diện
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const handle = () => {
        if (getThemePreference() !== 'system') {
            return;
        }
        applyResolvedTheme(resolveTheme('system'));
        window.dispatchEvent(new Event(DARK_THEME_EVENT));
    };
    if (typeof query.addEventListener === 'function') {
        query.addEventListener('change', handle);
    } else {
        // Trình duyệt cũ
        (query as any).addListener?.(handle);
    }
};

/** Hook cho nút chuyển đổi giao diện sáng/tối. */
const useTheme = () => {
    const [preference, setPreference] = useState<ThemePreference>(() => getThemePreference());
    const [resolved, setResolved] = useState<ResolvedTheme>(() => resolveTheme());

    useEffect(() => {
        const handle = () => {
            setPreference(getThemePreference());
            setResolved(resolveTheme());
        };
        window.addEventListener(DARK_THEME_EVENT, handle);
        return () => window.removeEventListener(DARK_THEME_EVENT, handle);
    }, []);

    const setTheme = (next: ThemePreference) => {
        applyThemePreference(next);
        setPreference(next);
        setResolved(resolveTheme(next));
    };

    /** Đảo giữa sáng và tối, ghi nhớ lựa chọn của người dùng. */
    const toggle = () => setTheme(resolved === 'dark' ? 'light' : 'dark');

    return {preference, resolved, setTheme, toggle};
};
