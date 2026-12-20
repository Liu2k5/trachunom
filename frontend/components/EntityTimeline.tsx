'use client';

import { useI18n } from '@/components/I18nProvider';
import type { SourceYear } from '@/lib/types';

/** Màu cho từng nguồn (lặp lại nếu nhiều nguồn). */
const COLORS = ['#3366cc', '#d73333', '#2f855a', '#b7791f', '#6b46c1', '#2c7a7b', '#c53030', '#4a5568'];

/**
 * Khoảng thời gian xuất hiện của một mục từ theo các nguồn tư liệu,
 * tương đương `DrawEntityYear` của bản Vaadin: mỗi nguồn là một băng
 * đặt trên trục năm. Trục được thu lại theo dữ liệu để khoảng ngắn vẫn đọc được.
 */
export default function EntityTimeline({ sources }: { sources?: SourceYear[] }) {
    const { t } = useI18n();
    const list = (sources ?? []).filter(source => source != null);
    if (list.length === 0) {
        return null;
    }

    const years = list.flatMap(source => [source.startYear, source.endYear]).filter((year): year is number => year != null);
    const minYear = years.length > 0 ? Math.min(...years) : 1000;
    const maxYear = years.length > 0 ? Math.max(...years) : 2000;
    const span = Math.max(maxYear - minYear, 50);
    const padding = Math.max(span * 0.15, 10);
    const startYear = Math.floor((minYear - padding) / 10) * 10;
    const endYear = Math.ceil((maxYear + padding) / 10) * 10;

    const percentOf = (year: number) =>
        Math.min(Math.max(((year - startYear) / (endYear - startYear)) * 100, 0), 100);

    const ticks = Array.from({ length: 5 }, (_, index) => {
        const value = startYear + ((endYear - startYear) * index) / 4;
        return Math.round(value / 5) * 5;
    });

    return (
        <div className="entity-timeline">
            {list.map((source, index) => {
                const from = source.startYear ?? source.endYear;
                const to = source.endYear ?? source.startYear;
                const left = from != null ? percentOf(from) : 0;
                const right = to != null ? percentOf(to) : 100;
                const width = Math.max(right - left, 1);
                const label = `${source.nameQngu ?? source.nameHnom ?? t('timeline.sourceFallback')} (${
                    source.startYear ?? '?'
                } – ${source.endYear ?? '?'})`;

                return (
                    <div key={source.id ?? index} className="entity-timeline__row">
                        <div className="entity-timeline__name" title={label}>
                            {source.nameQngu || source.nameHnom || '—'}
                        </div>
                        <div className="entity-timeline__track" title={label}>
                            {from != null && to != null && (
                                <span
                                    className="entity-timeline__bar"
                                    style={{
                                        left: `${left}%`,
                                        width: `${width}%`,
                                        background: COLORS[index % COLORS.length],
                                    }}
                                />
                            )}
                        </div>
                        <div className="entity-timeline__years">
                            {source.startYear ?? '?'}–{source.endYear ?? '?'}
                        </div>
                    </div>
                );
            })}

            <div className="entity-timeline__row entity-timeline__row--axis">
                <div className="entity-timeline__name" />
                <div className="entity-timeline__axis">
                    {ticks.map(tick => (
                        <span key={tick}>{tick}</span>
                    ))}
                </div>
                <div className="entity-timeline__years" />
            </div>
        </div>
    );
}
