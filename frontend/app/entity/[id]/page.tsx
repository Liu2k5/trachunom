import Link from 'next/link';
import { notFound } from 'next/navigation';
import EntityEvidence from '@/components/EntityEvidence';
import EntityEvolution from '@/components/EntityEvolution';
import EntityGlyphList from '@/components/EntityGlyphList';
import EntityTimeline from '@/components/EntityTimeline';
import FavoriteButton from '@/components/FavoriteButton';
import GlyphContent from '@/components/GlyphContent';
import MeaningEvolution from '@/components/MeaningEvolution';
import NomGlyph from '@/components/NomGlyph';
import PronunciationEvolution from '@/components/PronunciationEvolution';
import StructureGuide from '@/components/StructureGuide';
import StructureTree from '@/components/StructureTree';
import {
    getEntity,
    getPronunciationEvolution,
    getStructure,
    getStructureTree,
    loadEntityEvolutionBranches,
} from '@/lib/api';
import type { EntitySummary } from '@/lib/types';
import { getLocale } from '@/lib/i18n-server';
import { translate } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
    const { id } = await params;
    const entity = await getEntity(id).catch(() => undefined);
    const locale = await getLocale();
    const entry = translate(locale, 'entity.notFound');
    const site = translate(locale, 'site.name');
    return {
        title: entity ? `${entity.qnguString ?? entry} — ${site}` : `${entry} — ${site}`,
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
    const locale = await getLocale();
    const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
        translate(locale, key, params);

    const structureId = entity.structure?.id;
    const structure = structureId != null ? await getStructure(structureId).catch(() => undefined) : undefined;
    const tree = structureId != null ? await getStructureTree(structureId).catch(() => undefined) : undefined;
    const parts = structure?.parts ?? [];
    const ids = entity.structureIds ?? structure?.ids;
    const pronunciationEvolution =
        entity.pronunciation?.id != null
            ? await getPronunciationEvolution(entity.pronunciation.id).catch(() => undefined)
            : undefined;
    const evolutionBranches = (entity.evolutions?.length ?? 0) > 0
        ? await loadEntityEvolutionBranches(
              entity.evolutions,
              entity.id != null ? new Set([entity.id]) : new Set(),
          )
        : [];

    // Thông tin chữ: chỉ hiển thị khi chữ đã được mã hoá
    const character = entity.structure?.character;
    const codepoint = character?.characterString?.codePointAt(0);
    const radical = character?.radical;
    const radicalGlyph = radical?.string ?? character?.radicalString ?? null;
    // Giải nghĩa: ưu tiên danh sách từng dòng của backend, dự phòng lấy từ nhóm giải nghĩa
    const explanations =
        entity.explanations && entity.explanations.length > 0
            ? entity.explanations
            : (entity.meaning?.explanations ?? [])
                  .map(item => item.description ?? '')
                  .filter(text => text !== '');
    // Từ ghép: hiển thị từng thành phần bằng NomGlyph
    const compositionComponents = (entity.compositionComponents ?? []).filter(item => item != null);
    const isCompound = entity.compound === true && compositionComponents.length > 0;

    return (
        <div>
            <div className="d-flex flex-wrap align-items-center gap-2">
                <h1 className="mb-0">{entity.qnguString || t('entity.notFound')}</h1>
                {entity.id != null && (
                    <FavoriteButton
                        id={entity.id}
                        label={entity.qnguString}
                        hnom={entity.hnomString}
                    />
                )}
            </div>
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
                                    href={child.id != null && child.attested !== false ? `/entity/${child.id}` : undefined}
                                    title={child.explanationsString}
                                    size="lg"
                                    structureId={child.structureId}
                                />
                            ))}
                        </span>
                    ) : (
                        <span className={`nom-char-large${entity.attested === false ? ' nom-glyph--unattested' : ''}`}>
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
                                        <th scope="row">{t('entity.unicode')}</th>
                                        <td>
                                            <code>U+{codepoint.toString(16).toUpperCase()}</code>
                                        </td>
                                    </tr>
                                    <tr>
                                        <th scope="row">{t('entity.radical')}</th>
                                        <td>
                                            {radicalGlyph
                                                ? `${radicalGlyph}${radical?.strokeNumber != null ? ` (${t('entity.strokeCount', { count: radical.strokeNumber })})` : ''}`
                                                : '—'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <th scope="row">{t('entity.strokes')}</th>
                                        <td>
                                            {character.totalStrokeNumber ?? '—'}
                                            {character.additionalStrokeNumber != null
                                                ? t('entity.radicalPlus', { count: character.additionalStrokeNumber })
                                                : ''}
                                        </td>
                                    </tr>
                                    <tr>
                                        <th scope="row">{t('entity.ids')}</th>
                                        <td>
                                            <code className="nom-ids">{ids || '—'}</code>
                                        </td>
                                    </tr>
                                </>
                            ) : (
                                <tr>
                                    <th scope="row">{t('entity.charInfo')}</th>
                                    <td>{t('entity.notEncoded')}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

                <section>
                    {!isCompound && (
                        <div className="section-head">
                            <h2>{t('entity.structure')}</h2>
                            {structure && <StructureGuide operator={structure.operator} ids={ids} />}
                        </div>
                    )}
                    {!isCompound && (
                        tree ? (
                            <div className="my-3">
                                <StructureTree node={tree} />
                            </div>
                        ) : structure ? (
                            <p className="mb-0">
                                {t('entity.structureWithOperator')}{' '}
                                <span className="nom-char-medium">{structure.operator ?? '—'}</span>
                                {parts.length > 0 && (
                                    <>
                                        {' '}
                                        {t('entity.withParts')}{' '}
                                        {parts.map((part, index) => (
                                            <span key={index} className="nom-char-medium me-2">
                                                {part || '∅'}
                                            </span>
                                        ))}
                                    </>
                                )}
                            </p>
                        ) : (
                            <p className="text-secondary">{t('entity.noStructure')}</p>
                        )
                    ) 
                }

                </section>

                {(entity.pronunciation?.pronunciationString || pronunciationEvolution) && (
                    <section>
                        <h2>{t('entity.pronunciationEvolution')}</h2>
                        <PronunciationEvolution
                            node={pronunciationEvolution}
                            pronunciationString={entity.pronunciation?.pronunciationString}
                        />
                    </section>
                )}

                <section>
                    <h2>{t('entity.meaning')}</h2>
                    <MeaningEvolution meaning={entity.meaning} fallback={explanations} />
                </section>

                {(entity.sources?.length ?? 0) > 0 && (
                    <section>
                        <h2>{t('entity.timeline')}</h2>
                        <EntityTimeline sources={entity.sources} />
                    </section>
                )}

                <section>
                    <h2>{t('entity.synonyms')}</h2>
                    <EntityGlyphList items={entity.synonyms} />
                </section>

                <section>
                    <h2>{t('entity.variants')}</h2>
                    <EntityGlyphList items={entity.variants} />
                </section>

                <section>
                    <h2>{t('entity.beingSemantic')}</h2>
                    <EntityGlyphList items={entity.beingSemanticComponents} />
                </section>

                <section>
                    <h2>{t('entity.beingPhonetic')}</h2>
                    <EntityGlyphList items={entity.beingPhoneticComponents} />
                </section>

                <SameComponentSection title={t('entity.sameSemantic')} groups={entity.havingSameSemanticComponents} />
                <SameComponentSection title={t('entity.samePhonetic')} groups={entity.havingSamePhoneticComponents} />

                {evolutionBranches.length > 0 && (
                    <section>
                        <h2>{t('entity.evolution')}</h2>
                        <EntityEvolution branches={evolutionBranches} />
                    </section>
                )}

                {(entity.evidences?.length ?? 0) > 0 && (
                    <section>
                        <h2>{t('entity.evidence')}</h2>
                        <EntityEvidence items={entity.evidences} />
                    </section>
                )}

                {(entity.examples?.length ?? 0) > 0 && (
                    <section>
                        <h2>{t('entity.examples')}</h2>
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
                                                {example.page != null ? t('entity.examplePage', { page: example.page }) : ''}
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}
        </div>
    );
}
