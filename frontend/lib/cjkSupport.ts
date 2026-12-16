/**
 * Mức mã hoá chữ Hán mà trình duyệt/người dùng hiển thị được.
 *
 * Một số chữ Nôm nằm ngoài vùng CJK cơ bản (Ext-A…Ext-J). Nếu font của người
 * dùng không có chữ đó thì phải dựng lại hình chữ từ các bộ (xem `ComposedGlyph`).
 * Người dùng chọn mức cao nhất mình thấy được; lựa chọn lưu trong cookie `cjkExt`
 * giống bản Vaadin cũ.
 */

/** Các mức mở rộng CJK, theo đúng thứ tự mã hoá. */
export const CJK_EXT_LEVELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const;

export type CjkExtLevel = '0' | (typeof CJK_EXT_LEVELS)[number];

export const CJK_EXT_COOKIE = 'cjkExt';
/** Sự kiện phát ra khi người dùng đổi mức hiển thị. */
export const CJK_EXT_CHANGED = 'cjkExtChanged';
export const DEFAULT_CJK_EXT: CjkExtLevel = 'J';

const MAIN_RANGES: [number, number][] = [
    [0x4e00, 0x9fff], // CJK thống nhất
    [0x3000, 0x303f], // dấu câu CJK
    [0xf900, 0xfaff], // chữ tương thích
    [0x2e80, 0x2eff], // bộ thủ bổ sung
    [0x31C0, 0x31EF], // ký tự biểu diễn nét, cần phải thay thế bằng các kí tự cũ hơn 
                    // để có thể hiển thị trên thiết bị không hỗ trợ. tại glyphMetrics
    [0x3100, 0x312F], // ký tự Bopomofo
    [0x30A0, 0x30FF], // ký tự Katakana
];

const EXT_RANGES: [CjkExtLevel, number, number][] = [
    ['A', 0x3400, 0x4dbf],
    ['B', 0x20000, 0x2a6df],
    ['C', 0x2a700, 0x2b73f],
    ['D', 0x2b740, 0x2b81f],
    ['E', 0x2b820, 0x2ceaf],
    ['F', 0x2ceb0, 0x2ebef],
    ['G', 0x30000, 0x3134f],
    ['H', 0x31350, 0x323af],
    ['I', 0x2ebf0, 0x2ee5f],
    ['J', 0x323b0, 0x3347f],
];

/** Chữ đã được chuyển sang một mức mới hơn so với vị trí mã hoá ban đầu. */
const PLACE_EXCEPTIONS: [number, CjkExtLevel][] = [[0x2b735, 'H']];

/** Ba chữ mẫu đầu tiên của từng mức, dùng cho công cụ kiểm tra hiển thị. */
export const CJK_LEVEL_SAMPLES: { level: CjkExtLevel; label: string; samples: string }[] = [
    { level: '0', label: 'CJK Cơ bản', samples: String.fromCodePoint(0x4e00, 0x4e01, 0x4e02) },
    ...EXT_RANGES.map(([level, start]) => ({
        level,
        label: `CJK Ext-${level}`,
        samples: String.fromCodePoint(start, start + 1, start + 2),
    })),
];

/** Đọc mức hiển thị đang lưu trong cookie (mặc định là mức cao nhất). */
export function getCjkLevel(): CjkExtLevel {
    if (typeof document === 'undefined') {
        return DEFAULT_CJK_EXT;
    }
    const match = document.cookie
        .split(';')
        .map(part => part.trim())
        .find(part => part.startsWith(`${CJK_EXT_COOKIE}=`));
    const value = match?.slice(CJK_EXT_COOKIE.length + 1).trim() ?? '';
    return isCjkLevel(value) ? value : DEFAULT_CJK_EXT;
}

/** Lưu mức hiển thị và phát sự kiện để các chữ đang hiển thị vẽ lại. */
export function setCjkLevel(level: CjkExtLevel) {
    if (typeof document === 'undefined') {
        return;
    }
    document.cookie = `${CJK_EXT_COOKIE}=${level}; path=/; max-age=31536000; SameSite=Lax`;
    window.dispatchEvent(new Event(CJK_EXT_CHANGED));
}

export function isCjkLevel(value: string): value is CjkExtLevel {
    return value === '0' || (CJK_EXT_LEVELS as readonly string[]).includes(value);
}

/** Mức CJK thực tế của một mã Unicode (mức '0' là vùng cơ bản). */
export function cjkLevelOf(codepoint: number): CjkExtLevel {
    const exception = PLACE_EXCEPTIONS.find(([cp]) => cp === codepoint);
    if (exception) {
        return exception[1];
    }
    if (MAIN_RANGES.some(([start, end]) => start <= codepoint && codepoint <= end)) {
        return '0';
    }
    const extension = EXT_RANGES.find(([, start, end]) => start <= codepoint && codepoint <= end);
    return extension ? extension[0] : 'J';
}

/**
 * Mã Unicode này có hiển thị được với mức đã chọn hay không.
 * Mức '0' chỉ gồm vùng CJK cơ bản.
 */
export function inSupportedCjkRange(codepoint: number, level: CjkExtLevel = getCjkLevel()): boolean {
    if (level === '0') {
        return cjkLevelOf(codepoint) === '0';
    }
    const order: CjkExtLevel[] = ['0', ...CJK_EXT_LEVELS];
    return order.indexOf(cjkLevelOf(codepoint)) <= order.indexOf(level);
}

/** Chữ (chuỗi một ký tự) có hiển thị được ở mức đang chọn hay không. */
export function isCharacterDisplayable(character: string | undefined | null, level?: CjkExtLevel): boolean {
    const codepoint = character?.codePointAt(0);
    if (codepoint == null) {
        return false;
    }
    return inSupportedCjkRange(codepoint, level);
}
