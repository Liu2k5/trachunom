import Link from 'next/link';
import { notFound } from 'next/navigation';
import EntityEditor from '@/components/EntityEditor';
import EntityEvidence from '@/components/EntityEvidence';
import EntityGlyphList from '@/components/EntityGlyphList';
import EntityTimeline from '@/components/EntityTimeline';
import GlyphContent from '@/components/GlyphContent';
import NomGlyph from '@/components/NomGlyph';
import StructureGuide from '@/components/StructureGuide';
import StructureTree from '@/components/StructureTree';
import { getApiConfig, getEntity, getStructure, getStructureTree } from '@/lib/api';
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
                    <div className="fw-semibold nom-char-medium mb-1">{key}</div>
                    <EntityGlyphList items={items} />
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
    const tree = structureId != null ? await getStructureTree(structureId).catch(() => undefined) : undefined;
    const parts = structure?.parts ?? [];
    const ids = entity.structureIds ?? structure?.ids;
    // Chỉ hiện biểu mẫu sửa khi backend bật API cập nhật từ điển
    const apiConfig = await getApiConfig().catch(() => ({ updateEnabled: false }));

    // Thông tin chữ: chỉ hiển thị khi chữ đã được mã hoá
    const character = entity.structure?.character;
    const codepoint = character?.characterString?.codePointAt(0);
    const radical = character?.radical;
    const radicalGlyph = radical?.string ?? character?.radicalString ?? null;
    // Từ ghép: hiển thị từng thành phần bằng NomGlyph
    const compositionComponents = (entity.compositionComponents ?? []).filter(item => item != null);
    const isCompound = entity.compound === true && compositionComponents.length > 0;

    return (
        <div>
            <h1>{entity.qnguString || 'Mục từ'}</h1>
            <div className="d-flex flex-wrap align-items-start gap-4 my-3">
                <div className="flex-shrink-0">
                    {isCompound ? (
                        <span className="d-inline-flex flex-wrap align-items-end gap-3">
                            {compositionComponents.map((child, index) => (
                                <NomGlyph
                                    key={child.id ?? index}
                                    hnom={child.hnomString}
                                    qngu={child.qnguString}
                                    attested={child.attested !== false}
                                    href={child.id != null ? `/entity/${child.id}` : undefined}
                                    title={child.explanationsString}
                                    size="lg"
                                    structureId={child.structureId}
                                />
                            ))}
                        </span>
                    ) : (
                        <span className="nom-char-large">
                            <GlyphContent hnom={entity.hnomString} structureId={entity.structure?.id} />
                        </span>
                    )}
                </div>

                {!isCompound && (
                    <table className="table table-sm table-borderless mb-0 wiki-info-table" style={{ maxWidth: '26rem' }}>
                        <tbody>
                            {character && codepoint != null ? (
                                <>
                                    <tr>
                                        <th scope="row">Mã Unicode</th>
                                        <td>
                                            <code>U+{codepoint.toString(16).toUpperCase()}</code>
                                        </td>
                                    </tr>
                                    <tr>
                                        <th scope="row">Bộ thủ</th>
                                        <td>
                                            {radicalGlyph
                                                ? `${radicalGlyph}${radical?.strokeNumber != null ? ` (${radical.strokeNumber} nét)` : ''}`
                                                : '—'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <th scope="row">Số nét</th>
                                        <td>
                                            {character.totalStrokeNumber ?? '—'}
                                            {character.additionalStrokeNumber != null
                                                ? ` (bộ thủ + ${character.additionalStrokeNumber})`
                                                : ''}
                                        </td>
                                    </tr>
                                    <tr>
                                        <th scope="row">IDS</th>
                                        <td>
                                            <code className="nom-ids">{ids || '—'}</code>
                                        </td>
                                    </tr>
                                </>
                            ) : (
                                <tr>
                                    <th scope="row">Thông tin chữ</th>
                                    <td>Chưa được mã hóa</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

                <section>
                    <div className="section-head">
                        <h2>Cấu tạo</h2>
                        {structure && <StructureGuide operator={structure.operator} ids={ids} />}
                    </div>
                    {tree ? (
                        <div className="my-3">
                            <StructureTree node={tree} />
                        </div>
                    ) : structure ? (
                        <p className="mb-0">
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

                {(entity.sources?.length ?? 0) > 0 && (
                    <section>
                        <h2>Thời gian xuất hiện</h2>
                        <EntityTimeline sources={entity.sources} />
                    </section>
                )}

                <section>
                    <h2>Từ đồng nghĩa</h2>
                    <EntityGlyphList items={entity.synonyms} />
                </section>

                <section>
                    <h2>Dị thể</h2>
                    <EntityGlyphList items={entity.variants} />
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

                {(entity.evidences?.length ?? 0) > 0 && (
                    <section>
                        <h2>Dẫn chứng hình ảnh</h2>
                        <EntityEvidence items={entity.evidences} />
                    </section>
                )}

                {(entity.examples?.length ?? 0) > 0 && (
                    <section>
                        <h2>Ví dụ</h2>
                        <ul className="mb-0">
                            {entity.examples?.map((example, index) => {
                                const words = (example.exampleWords ?? [])
                                    .filter(word => word?.entity != null && (word.entity.hnomString ?? '').trim().length > 0)
                                    .sort((left, right) => (left.position ?? 0) - (right.position ?? 0));

                                return (
                                    <li key={example.id ?? index} className="mb-2">
                                        {words.length > 0 ? (
                                            <EntityGlyphList items={words.map(word => word.entity as EntitySummary)} tight />
                                        ) : (
                                            <NomGlyph hnom={example.hnomString} qngu={example.qnguString} size="sm" />
                                        )}
                                        {(example.sourceNameQngu || example.page != null) && (
                                            <div className="small text-secondary">
                                                {example.sourceNameQngu}
                                                {example.page != null ? `, tr. ${example.page}` : ''}
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                {apiConfig.updateEnabled && entity.id != null && (
                    <EntityEditor
                        entityId={entity.id}
                        description={entity.description}
                        compound={entity.compound === true}
                        attested={entity.attested !== false}
                        standardised={entity.standardised === true}
                        character={
                            codepoint != null
                                ? {
                                      unicode: codepoint,
                                      ids: character?.ids ?? ids,
                                      additionalStrokeNumber: character?.additionalStrokeNumber,
                                      totalStrokeNumber: character?.totalStrokeNumber,
                                  }
                                : undefined
                        }
                    />
                )}
        </div>
    );
}
