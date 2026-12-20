'use client';

import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import type {CSSProperties} from 'react';
import NomGlyph from './NomGlyph';
import {useI18n} from '@/components/I18nProvider';
import type {EntitySummary} from '@/lib/types';

/** Thời gian giữ để coi là "nhấn giữ" (ms). */
const LONG_PRESS_MS = 450;

/**
 * Danh sách thực thể hiển thị theo chiều ngang (cùng hình bàng, cùng thanh bàng,
 * từ đồng nghĩa, dị thể, các từ trong câu ví dụ…):
 * - nhấn nhanh / bấm chuột: mở trang mục từ;
 * - nhấn giữ (hoặc rê chuột) : hiện tooltip ghi ý nghĩa.
 *
 * Các mục được đánh dấu theo vị trí (index) chứ không theo id, vì một câu ví dụ
 * có thể lặp lại cùng một thực thể nhiều lần.
 */
export default function EntityGlyphList({items, tight = false}: {items?: EntitySummary[]; tight?: boolean}) {
    const {t} = useI18n();
    const list = (items ?? []).filter(item => item != null);
    const [tooltipIndex, setTooltipIndex] = useState<number | null>(null);
    const [tooltipShift, setTooltipShift] = useState(0);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const longPressRef = useRef(false);
    const linkRefs = useRef(new Map<number, HTMLElement>());

    const clearTimer = () => {
        if (timerRef.current != null) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    // Dọn timer khi component bị gỡ
    useEffect(() => clearTimer, []);

    /** Kẹp tooltip vào trong khung nhìn để không bị cắt ở mép. */
    const showTooltip = (index: number) => {
        setTooltipIndex(index);
        const element = linkRefs.current.get(index);
        if (!element || typeof window === 'undefined') {
            setTooltipShift(0);
            return;
        }
        const rect = element.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const halfWidth = Math.min(260, window.innerWidth * 0.8) / 2 + 8;
        const clampedCenter = Math.min(Math.max(center, halfWidth), window.innerWidth - halfWidth);
        setTooltipShift(clampedCenter - center);
    };

    const startPress = (index: number) => {
        longPressRef.current = false;
        clearTimer();
        timerRef.current = setTimeout(() => {
            longPressRef.current = true;
            showTooltip(index);
        }, LONG_PRESS_MS);
    };

    const cancelPress = () => {
        clearTimer();
    };

    const hideTooltip = () => {
        clearTimer();
        setTooltipIndex(null);
        setTooltipShift(0);
    };

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        if (longPressRef.current) {
            // Nhấn giữ: không điều hướng, chỉ giữ tooltip
            event.preventDefault();
            longPressRef.current = false;
            return;
        }
        hideTooltip();
    };

    if (list.length === 0) {
        return <p className="text-secondary small mb-0">{t('common.none')}</p>;
    }

    return (
        <ul className={`entity-strip${tight ? ' entity-strip--tight' : ''}`}>
            {list.map((item, index) => {
                const id = item.id;
                const attested = item.attested !== false;
                const active = tooltipIndex === index;
                const tooltipText = item.explanationsString || item.description || item.qnguString || '';
                const refCallback = (element: HTMLElement | null) => {
                    if (element) {
                        linkRefs.current.set(index, element);
                    } else {
                        linkRefs.current.delete(index);
                    }
                };
                const interactionProps = {
                    className: `entity-strip__link${attested ? '' : ' entity-strip__link--disabled'}`,
                    'aria-describedby': active ? `entity-tip-${index}` : undefined,
                    onClick: handleClick,
                    onPointerDown: () => startPress(index),
                    onPointerUp: cancelPress,
                    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
                        // Chuột: rê vào là hiện tooltip (cảm ứng vẫn dùng nhấn giữ)
                        if (event.pointerType === 'mouse') {
                            showTooltip(index);
                        }
                    },
                    onPointerLeave: hideTooltip,
                    onPointerCancel: hideTooltip,
                    onFocus: () => showTooltip(index),
                    onBlur: hideTooltip,
                    onContextMenu: (event: React.MouseEvent<HTMLElement>) => {
                        if (longPressRef.current) {
                            event.preventDefault();
                        }
                    },
                };
                const glyph = (
                    <NomGlyph
                        hnom={item.hnomString}
                        qngu={item.qnguString}
                        attested={attested}
                        size="sm"
                        structureId={item.structureId}
                    />
                );

                return (
                    <li key={`${id ?? 'item'}-${index}`} className="entity-strip__item">
                        {attested && id != null ? (
                            <Link href={`/entity/${id}`} ref={refCallback} {...interactionProps}>
                                {glyph}
                            </Link>
                        ) : (
                            <span
                                ref={refCallback}
                                role="img"
                                tabIndex={0}
                                aria-disabled="true"
                                {...interactionProps}
                            >
                                {glyph}
                            </span>
                        )}

                        {active && tooltipText && (
                            <span
                                className="entity-strip__tip"
                                role="tooltip"
                                id={`entity-tip-${index}`}
                                style={{'--tip-shift': `${tooltipShift}px`} as CSSProperties}
                            >
                                {tooltipText}
                            </span>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
