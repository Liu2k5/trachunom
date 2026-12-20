'use client';

import { createContext, useContext, useMemo } from 'react';
import { DEFAULT_LOCALE, translate } from '@/lib/i18n';
import type { Locale, TranslateParams, TranslationKey } from '@/lib/i18n';

type I18nContextValue = {
    locale: Locale;
    t: (key: TranslationKey, params?: TranslateParams) => string;
};

const I18nContext = createContext<I18nContextValue>({
    locale: DEFAULT_LOCALE,
    t: (key, params) => translate(DEFAULT_LOCALE, key, params),
});

/** Cung cấp ngôn ngữ giao diện cho các component client. */
export default function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
    const value = useMemo<I18nContextValue>(
        () => ({
            locale,
            t: (key, params) => translate(locale, key, params),
        }),
        [locale],
    );

    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Ngôn ngữ hiện tại và hàm dịch chuỗi giao diện. */
export function useI18n(): I18nContextValue {
    return useContext(I18nContext);
}
