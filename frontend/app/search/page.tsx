import type { Metadata } from 'next';
import CompositionSearch from '@/components/CompositionSearch';
import SearchForm from '@/components/SearchForm';
import NomGlyph from '@/components/NomGlyph';
import { searchEntities } from '@/lib/api';
import { correct } from '@/lib/inputUtils';
import { getLocale } from '@/lib/i18n-server';
import { translate } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getLocale();
    return { title: translate(locale, 'search.metaTitle') };
}

/** Ký tự bao IDS: công thức cấu tạo không đi qua bước sửa lỗi gõ quốc ngữ. */
const IDS_OPERATOR_PATTERN = /[\u2FF0-\u2FFF]/;

export default async function SearchPage({
    searchParams,
}: {
    searchParams: Promise<{ q?: string; compose?: string }>;
}) {
    const { q, compose } = await searchParams;
    const rawQuery = (q ?? '').trim();
    // Chuẩn hoá cách gõ quốc ngữ như ô tìm kiếm của bản Vaadin (f → ph, j → gi, …),
    // trừ khi người dùng đang tra bằng xâu cấu tạo (IDS).
    // const query = rawQuery && !IDS_OPERATOR_PATTERN.test(rawQuery) ? correct(rawQuery).trim() : rawQuery;
    const query = rawQuery.toLowerCase().trim(); // Không sửa lỗi gõ quốc ngữ nữa
    const locale = await getLocale();
    const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
        translate(locale, key, params);

    let results: Awaited<ReturnType<typeof searchEntities>> = [];
    let error: string | undefined;
    if (query) {
        try {
            results = await searchEntities(query);
        } catch {
            error = t('search.connectionError');
        }
    }

    return (
        <div>
            <h1>{t('search.heading')}</h1>

            <div className="my-3">
                <SearchForm defaultValue={query} />
            </div>

            <CompositionSearch initialOpen={compose === '1'} initialFormula={IDS_OPERATOR_PATTERN.test(query) ? query : ''} />

            {!query && <p className="text-secondary">{t('search.enterQuery')}</p>}

            {query && error && (
                <div className="alert alert-warning" role="alert">
                    {error}
                </div>
            )}

            {query && !error && results.length === 0 && (
                <p>{t('search.noResults', { query })}</p>
            )}

            {query && results.length > 0 && (
                <>
                    <p className="text-secondary small mb-2">
                        {t('search.resultsCount', { count: results.length, query })}
                    </p>
                    <ul className="list-unstyled wiki-list">
                        {results.map((item, index) => (
                            <li key={item.id ?? index} className="border-bottom py-2">
                                <div className="d-flex align-items-center gap-3">
                                    <NomGlyph
                                        hnom={item.hnomString}
                                        qngu={item.qnguString}
                                        attested={item.attested !== false}
                                        href={`/entity/${item.id}`}
                                        title={item.explanationsString}
                                        size="md"
                                        structureId={item.structureId}
                                    />
                                    <div>
                                        {item.explanationsString && (
                                            <div className="small text-secondary">{item.explanationsString}</div>
                                        )}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}
