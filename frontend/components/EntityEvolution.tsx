'use client';

import NomGlyph from '@/components/NomGlyph';
import {useI18n} from '@/components/I18nProvider';
import type {EntityEvolutionBranch} from '@/lib/types';

/**
 * Cây diễn biến thực thể, tương đương `DrawEvolution` của bản Vaadin cũ:
 * mỗi biến đổi là một thẻ gồm mô tả, chữ nguồn (kèm ý nghĩa) và các biến đổi
 * dẫn tới chính chữ nguồn đó (đệ quy).
 */
export default function EntityEvolution({branches}: {branches: EntityEvolutionBranch[]}) {
    const list = (branches ?? []).filter(branch => branch != null);
    if (list.length === 0) {
        return null;
    }
    return (
        <div className="entity-evo">
            {list.map((branch, index) => (
                <EntityEvolutionCard key={`${branch.fromEntityId ?? 'branch'}-${index}`} branch={branch} />
            ))}
        </div>
    );
}

function EntityEvolutionCard({branch}: {branch: EntityEvolutionBranch}) {
    const {t} = useI18n();
    const from = branch.fromEntity;

    return (
        <div className="entity-evo__card">
            <div className="entity-evo__desc">{branch.description || t('evo.fallback')}</div>
            <div className="entity-evo__glyph">
                {from ? (
                    <NomGlyph
                        hnom={from.hnomString}
                        qngu={from.qnguString}
                        attested={from.attested !== false}
                        href={from.id != null && from.attested !== false ? `/entity/${from.id}` : undefined}
                        title={from.explanationsString}
                        size="md"
                        structureId={from.structureId}
                    />
                ) : (
                    <span className="text-secondary">—</span>
                )}
            </div>
            {from?.explanationsString && (
                <p className="entity-evo__meaning">{from.explanationsString}</p>
            )}
            {branch.parents.length > 0 && (
                <div className="entity-evo__parents">
                    <EntityEvolution branches={branch.parents} />
                </div>
            )}
        </div>
    );
}
