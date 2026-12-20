'use client';

import { useI18n } from '@/components/I18nProvider';
import type { PronunciationEvolutionNode } from '@/lib/types';

/**
 * Diễn biến âm đọc của một cách đọc, tương đương `DrawPronunciationEvolution`
 * của bản Vaadin cũ:
 * - bên trái là các âm trước đó (kèm mũi tên → hướng tới âm hiện tại);
 * - ở giữa là âm hiện tại;
 * - bên phải / phía dưới là các âm về sau (→ âm sau).
 */
export default function PronunciationEvolution({
    node,
    pronunciationString,
}: {
    node?: PronunciationEvolutionNode;
    pronunciationString?: string;
}) {
    const { t } = useI18n();
    const current = node?.pronunciationString ?? pronunciationString ?? '';
    const ancestors = (node?.ancestors ?? []).filter(item => item != null);
    const descendants = (node?.descendants ?? []).filter(item => item != null);

    if (!current && ancestors.length === 0 && descendants.length === 0) {
        return <p className="text-secondary small mb-0">{t('common.noData')}</p>;
    }

    return (
        <div className="pron-evo">
            {ancestors.length > 0 && <PronunciationAncestors nodes={ancestors} />}
            <span className="pron-evo__current">{current || '—'}</span>
            {descendants.length > 0 && <PronunciationDescendants nodes={descendants} />}
        </div>
    );
}

function PronunciationAncestors({ nodes }: { nodes: PronunciationEvolutionNode[] }) {
    return (
        <div className="pron-evo__ancestors">
            {nodes.map((node, index) => (
                <div key={node.id ?? `ancestor-${index}`} className="pron-evo__ancestor">
                    {(node.ancestors ?? []).length > 0 && (
                        <PronunciationAncestors nodes={(node.ancestors ?? []).filter(item => item != null)} />
                    )}
                    <span className="pron-evo__edge pron-evo__edge--in">
                        {node.pronunciationString ?? '—'} →
                    </span>
                </div>
            ))}
        </div>
    );
}

function PronunciationDescendants({ nodes }: { nodes: PronunciationEvolutionNode[] }) {
    return (
        <div className="pron-evo__descendants">
            {nodes.map((node, index) => (
                <div key={node.id ?? `descendant-${index}`} className="pron-evo__descendant">
                    <span className="pron-evo__edge pron-evo__edge--out">
                        → {node.pronunciationString ?? '—'}
                    </span>
                    {(node.descendants ?? []).length > 0 && (
                        <PronunciationDescendants
                            nodes={(node.descendants ?? []).filter(item => item != null)}
                        />
                    )}
                </div>
            ))}
        </div>
    );
}
