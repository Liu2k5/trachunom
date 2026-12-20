'use client';

import {Fragment} from 'react';
import {useI18n} from '@/components/I18nProvider';
import type {MeaningDto} from '@/lib/types';

type MeaningLevel = {
    id?: number;
    explanations: string[];
};

/** Gom chuỗi ý nghĩa gốc (đi theo `origin`) thành các tầng từ hiện tại lên gốc. */
function collectMeaningLevels(meaning?: MeaningDto | null, fallback?: string[]): MeaningLevel[] {
    const levels: MeaningLevel[] = [];
    const visited = new Set<number>();
    let current: MeaningDto | null | undefined = meaning;
    let first = true;

    while (current && levels.length < 12) {
        if (current.id != null) {
            if (visited.has(current.id)) {
                break;
            }
            visited.add(current.id);
        }
        const explanations = (current.explanations ?? [])
            .map(item => item?.description ?? '')
            .filter(text => text.length > 0);

        if (explanations.length > 0) {
            levels.push({id: current.id, explanations});
        } else if (first && fallback && fallback.length > 0) {
            levels.push({id: current.id, explanations: fallback});
        }

        current = current.origin;
        first = false;
    }

    // Mục từ có danh sách giải nghĩa nhưng chưa gắn meaning đầy đủ
    if (levels.length === 0 && fallback && fallback.length > 0) {
        levels.push({explanations: fallback});
    }

    return levels;
}

/**
 * Diễn biến ý nghĩa theo chuỗi ý nghĩa gốc, tương đương `DrawMeaningEvolution`
 * của bản Vaadin cũ: giải nghĩa hiện tại, mũi tên ↑, rồi tới ý nghĩa gốc.
 */
export default function MeaningEvolution({
    meaning,
    fallback,
}: {
    meaning?: MeaningDto | null;
    fallback?: string[];
}) {
    const {t} = useI18n();
    const levels = collectMeaningLevels(meaning, fallback);
    if (levels.length === 0) {
        return <p className="text-secondary mb-0">{t('common.noData')}</p>;
    }

    return (
        <div className="meaning-evo">
            {levels.map((level, levelIndex) => (
                <Fragment key={level.id ?? `meaning-level-${levelIndex}`}>
                    {levelIndex > 0 && (
                        <div className="meaning-evo__arrow" aria-hidden="true">
                            ↑
                        </div>
                    )}
                    <div className="meaning-evo__level">
                        {level.explanations.map((description, index) => (
                            <div key={index} className="meaning-evo__item">
                                <span className="meaning-evo__index">{index + 1}.</span>{' '}
                                {description}
                            </div>
                        ))}
                    </div>
                </Fragment>
            ))}
        </div>
    );
}
