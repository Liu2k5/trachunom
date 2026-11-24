import Link from 'next/link';
import SearchForm from '@/components/SearchForm';
import { searchEntities } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
    title: 'Kết quả tra cứu — Tra Chữ Nôm',
};

export default async function SearchPage({
    searchParams,
}: {
    searchParams: Promise<{ q?: string }>;
}) {
    const { q } = await searchParams;
    const query = (q ?? '').trim();

    let results: Awaited<ReturnType<typeof searchEntities>> = [];
    let error: string | undefined;
    if (query) {
        try {
            results = await searchEntities(query);
        } catch {
            error = 'Không kết nối được tới máy chủ dữ liệu. Vui lòng thử lại sau.';
        }
    }

    return (
        <div>
            <h1>Tra cứu</h1>

            <div className="my-3">
                <SearchForm defaultValue={query} />
            </div>

            {!query && <p className="text-secondary">Nhập từ cần tra ở ô phía trên.</p>}

            {query && error && (
                <div className="alert alert-warning" role="alert">
                    {error}
                </div>
            )}

            {query && !error && results.length === 0 && (
                <p>
                    Không tìm thấy kết quả nào cho <strong>{query}</strong>.
                </p>
            )}

            {query && results.length > 0 && (
                <>
                    <p className="text-secondary small mb-2">
                        {results.length} kết quả cho <strong>{query}</strong>
                    </p>
                    <ul className="list-unstyled wiki-list">
                        {results.map((item, index) => (
                            <li key={item.id ?? index} className="border-bottom py-2">
                                <div className="d-flex align-items-baseline gap-3">
                                    <span className="nom-char-medium">{item.hnomString}</span>
                                    <div>
                                        <Link href={`/entity/${item.id}`} className="fw-semibold">
                                            {item.qnguString || `Thực thể #${item.id}`}
                                        </Link>
                                        {item.pronunciationString && (
                                            <span className="text-secondary small ms-2">
                                                /{item.pronunciationString}/
                                            </span>
                                        )}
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
