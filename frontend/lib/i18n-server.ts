import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from '@/lib/i18n';
import type { Locale } from '@/lib/i18n';

/** Đọc ngôn ngữ giao diện đã lưu trong cookie (mặc định tiếng Việt). */
export async function getLocale(): Promise<Locale> {
    const cookieStore = await cookies();
    const value = cookieStore.get(LOCALE_COOKIE)?.value;
    return isLocale(value) ? value : DEFAULT_LOCALE;
}
