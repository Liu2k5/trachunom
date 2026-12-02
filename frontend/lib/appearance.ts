/** Cỡ chữ và chiều rộng trang, lưu trong cookie để layout đọc được ở server. */

export const FONT_SIZE_COOKIE = 'fontSize';
export const CONTENT_WIDTH_COOKIE = 'contentWidth';

export type FontSize = 'small' | 'normal' | 'large';
export type ContentWidth = 'normal' | 'wide';

/** Các lựa chọn cỡ chữ cho nút trên thanh trên. */
export const FONT_SIZE_OPTIONS: { value: FontSize; label: string }[] = [
    { value: 'small', label: 'Nhỏ' },
    { value: 'normal', label: 'Tiêu chuẩn' },
    { value: 'large', label: 'Lớn' },
];

/** Các lựa chọn chiều rộng vùng nội dung. */
export const CONTENT_WIDTH_OPTIONS: { value: ContentWidth; label: string }[] = [
    { value: 'normal', label: 'Tiêu chuẩn' },
    { value: 'wide', label: 'Rộng' },
];

export function isFontSize(value: string | undefined | null): value is FontSize {
    return value === 'small' || value === 'normal' || value === 'large';
}

export function isContentWidth(value: string | undefined | null): value is ContentWidth {
    return value === 'normal' || value === 'wide';
}

/** Áp dụng cỡ chữ và chiều rộng cho thẻ <html> (CSS đọc qua data-*). */
export function applyAppearance(fontSize: FontSize, contentWidth: ContentWidth) {
    if (typeof document === 'undefined') {
        return;
    }
    const root = document.documentElement;
    root.setAttribute('data-font-size', fontSize);
    root.setAttribute('data-width', contentWidth);
}

/** Lưu lựa chọn cỡ chữ rồi áp dụng ngay. */
export function setFontSize(fontSize: FontSize) {
    if (typeof document === 'undefined') {
        return;
    }
    document.cookie = `${FONT_SIZE_COOKIE}=${fontSize}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.setAttribute('data-font-size', fontSize);
}

/** Lưu lựa chọn chiều rộng trang rồi áp dụng ngay. */
export function setContentWidth(contentWidth: ContentWidth) {
    if (typeof document === 'undefined') {
        return;
    }
    document.cookie = `${CONTENT_WIDTH_COOKIE}=${contentWidth}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.setAttribute('data-width', contentWidth);
}
