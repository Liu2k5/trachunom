'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/components/I18nProvider';
import { LOCALES, LOCALE_NAMES, isLocale, setLocaleCookie } from '@/lib/i18n';

/** Ô chọn ngôn ngữ giao diện trên thanh trên. */
export default function LanguageSwitcher() {
    const { locale, t } = useI18n();
    const router = useRouter();

    return (
        <label className="d-flex align-items-center gap-1 mb-0 small text-secondary">
            {t('toolbar.language')}
            <select
                className="form-select form-select-sm w-auto"
                value={locale}
                title={t('toolbar.language')}
                aria-label={t('toolbar.language')}
                onChange={event => {
                    const next = event.target.value;
                    if (!isLocale(next)) {
                        return;
                    }
                    setLocaleCookie(next);
                    document.documentElement.lang = next;
                    router.refresh();
                }}
            >
                {LOCALES.map(item => (
                    <option key={item} value={item}>
                        {LOCALE_NAMES[item]}
                    </option>
                ))}
            </select>
        </label>
    );
}
