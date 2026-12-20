'use client';

import { useI18n } from '@/components/I18nProvider';

export default function SearchForm({ defaultValue = '' }: { defaultValue?: string }) {
    const { t } = useI18n();
    return (
        <form action="/search" method="get" className="row g-2 align-items-center">
            <div className="col">
                <label className="visually-hidden" htmlFor="q">
                    {t('search.formLabel')}
                </label>
                <input
                    id="q"
                    name="q"
                    type="search"
                    className="form-control form-control-lg"
                    placeholder={t('search.formPlaceholder')}
                    defaultValue={defaultValue}
                    autoComplete="off"
                    autoFocus
                />
            </div>
            <div className="col-auto">
                <button type="submit" className="btn btn-primary btn-lg">
                    {t('search.submit')}
                </button>
            </div>
        </form>
    );
}
