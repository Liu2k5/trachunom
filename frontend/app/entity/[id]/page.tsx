import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getEntity, getStructure } from '@/lib/api';
import type { EntitySummary } from '@/lib/types';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
    const { id } = await params;
    const entity = await getEntity(id).catch(() => undefined);
    return {
        title: entity ? `${entity.qnguString ?? 'Mục từ'} — Tra Chữ Nôm` : 'Mục từ — Tra Chữ Nôm',
    };
}

function EntityLinks({ items }: { items?: EntitySummary[] }) {
    const list = (items ?? []).filter(item => item != null);
    if (list.length === 0) {
        return <p className="text-secondary small mb-0">Không có.</p>;
    }
    return (
        <ul className="list-unstyled wiki-list mb-0">
            {list.map((item, index) => (
                <li key={item.id ?? index} className="py-1">
                    <span className="nom-char-medium me-2">{item.hnomString}</span>
                    <Link href={`/entity/${item.id}`}>{item.qnguString || `Thực thể #${item.id}`}</Link>
                    {item.explanationsString && (
                        <span className="text-secondary small"> — {item.explanationsString}</span>
                    )}
                </li>
            ))}
        </ul>
    );
}

function SameComponentSection({
    title,
    groups,
}: {
    title: string;
    groups?: Record<string, EntitySummary[]>;
}) {
    const entries = Object.entries(groups ?? {});
    if (entries.length === 0) {
        return null;
    }
    return (
        <section>
            <h2>{title}</h2>
            {entries.map(([key, items]) => (
                <div key={key} className="mb-2">
                    <div className="fw-semibold nom-char-medium">{key}</div>
                    <EntityLinks items={items} />
                </div>
            ))}
        </section>
    );
}

export default async function EntityPage({ params }: PageProps) {
    const { id } = await params;

    const entity = await getEntity(id).catch(() => undefined);
    if (!entity) {
        notFound();
    }

    const structureId = entity.structure?.id;
    const structure = structureId != null ? await getStructure(structureId).catch(() => undefined) : undefined;
    const parts = structure?.parts ?? [];
    const ids = entity.structureIds ?? structure?.ids;

    return (
        <div className="row">
            <div className="col-lg-8">
                <h1>{entity.qnguString || 'Mục từ'}</h1>

                <p className="wiki-lead">
                    <strong className="nom-char-medium">{entity.hnomString}</strong>
                    {entity.pronunciation?.pronunciationString && (
                        <>
                            {' '}
                            đọc là <em>/{entity.pronunciation.pronunciationString}/</em>
                        </>
                    )}
                    {entity.explanationsString ? <> — {entity.explanationsString}</> : <> là một mục từ chữ Nôm.</>}
                </p>

                <section>
                    <h2>Cấu tạo</h2>
                    {structure ? (
                        <>
                            <p className="mb-1">
                                Cấu tạo gồm ký tự bao <span className="nom-char-medium">{structure.operator ?? '—'}</span>
                                {parts.length > 0 && (
                                    <>
                                        {' '}
                                        với các bộ:{' '}
                                        {parts.map((part, index) => (
                                            <span key={index} className="nom-char-medium me-2">
                                                {part || '∅'}
                                            </span>
                                        ))}
                                    </>
                                )}
                            </p>
                            {ids && (
                                <p className="text-secondary small mb-0">
                                    Xâu mô tả tự hình (IDS): <code className="nom-ids">{ids}</code>
                                </p>
                            )}
                        </>
                    ) : (
                        <p className="text-secondary">Chưa có dữ liệu cấu tạo.</p>
                    )}
                </section>

                <section>
                    <h2>Ý nghĩa</h2>
                    <p className="mb-0">
                        {entity.meaning?.explanationsString || entity.explanationsString || 'Chưa có dữ liệu.'}
                    </p>
                </section>

                <section>
                    <h2>Từ đồng nghĩa</h2>
                    <EntityLinks items={entity.synonyms} />
                </section>

                <section>
                    <h2>Dị thể</h2>
                    <EntityLinks items={entity.variants} />
                </section>

                <SameComponentSection title="Cùng hình bàng" groups={entity.havingSameSemanticComponents} />
                <SameComponentSection title="Cùng thanh bàng" groups={entity.havingSamePhoneticComponents} />

                {(entity.evolutions?.length ?? 0) > 0 && (
                    <section>
                        <h2>Diễn biến</h2>
                        <ul className="mb-0">
                            {entity.evolutions?.map((evolution, index) => (
                                <li key={index}>
                                    {evolution.description || 'Biến đổi'}
                                    {evolution.fromEntity?.qnguString && (
                                        <>
                                            {' '}
                                            — từ{' '}
                                            <Link href={`/entity/${evolution.fromEntityId}`}>
                                                {evolution.fromEntity.qnguString}
                                            </Link>
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {(entity.examples?.length ?? 0) > 0 && (
                    <section>
                        <h2>Ví dụ</h2>
                        <ul className="mb-0">
                            {entity.examples?.map((example, index) => (
                                <li key={example.id ?? index} className="mb-2">
                                    <span className="nom-char-medium me-2">{example.hnomString}</span>
                                    {example.qnguString && <em>{example.qnguString}</em>}
                                    {(example.sourceNameQngu || example.page != null) && (
                                        <div className="small text-secondary">
                                            {example.sourceNameQngu}
                                            {example.page != null ? `, tr. ${example.page}` : ''}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>

            <aside className="col-lg-4 order-lg-last mb-4">
                <table className="table table-sm wiki-infobox mb-0">
                    <tbody>
                        <tr>
                            <th scope="row">Chữ Nôm</th>
                            <td>
                                <span className="nom-char-large">{entity.hnomString}</span>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">Quốc ngữ</th>
                            <td>{entity.qnguString || '—'}</td>
                        </tr>
                        <tr>
                            <th scope="row">Cách đọc</th>
                            <td>{entity.pronunciation?.pronunciationString || '—'}</td>
                        </tr>
                        <tr>
                            <th scope="row">Bộ thủ</th>
                            <td>{entity.structure?.character?.radical?.characterString || '—'}</td>
                        </tr>
                        <tr>
                            <th scope="row">Số nét</th>
                            <td>{entity.structure?.character?.totalStrokeNumber ?? '—'}</td>
                        </tr>
                        <tr>
                            <th scope="row">IDS</th>
                            <td>
                                <code>{ids || '—'}</code>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">Trạng thái</th>
                            <td>
                                {entity.attested ? 'Đã ghi nhận' : 'Chưa ghi nhận'}
                                {entity.standardised ? ', đã chuẩn hoá' : ''}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </aside>
        </div>
    );
}
