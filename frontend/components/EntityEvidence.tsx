/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/components/I18nProvider';
import type { ImageEvidence } from '@/lib/types';

type NaturalSize = { width: number; height: number };

/**
 * Một vùng dẫn chứng của thực thể: hiển thị ảnh nhỏ đã cắt theo vùng đánh dấu
 * (nếu có) hoặc ảnh gốc kèm khung khoanh. Bấm vào ảnh để mở trang `/media` với
 * ảnh gốc và thông tin vùng được chọn.
 */
function EvidenceItem({ item, index }: { item: ImageEvidence; index: number }) {
    const { t } = useI18n();
    const [natural, setNatural] = useState<NaturalSize>();
    const imageRef = useRef<HTMLImageElement>(null);

    // Ảnh có thể đã tải xong trước khi React gắn sự kiện onLoad (ảnh trong cache):
    // đọc lại kích thước thật để vẫn vẽ được vùng đánh dấu.
    useEffect(() => {
        const image = imageRef.current;
        if (image && image.complete && image.naturalWidth > 0) {
            setNatural({ width: image.naturalWidth, height: image.naturalHeight });
        }
    }, [item.link, item.cropLink]);

    const { x, y, width, height } = item;
    // Ưu tiên ảnh nhỏ đã cắt: chỉ ảnh gốc mới cần khung khoanh vùng
    const cropped = item.cropLink != null && item.cropLink !== '';
    const source = cropped ? item.cropLink : item.link;
    const hasRect =
        natural != null &&
        x != null && y != null && width != null && height != null &&
        width > 0 && height > 0 && natural.width > 0 && natural.height > 0;

    // Vị trí vùng đánh dấu tính theo phần trăm để khớp mọi cỡ hiển thị
    const markStyle = hasRect
        ? {
              left: `${(x! / natural!.width) * 100}%`,
              top: `${(y! / natural!.height) * 100}%`,
              width: `${(width! / natural!.width) * 100}%`,
              height: `${(height! / natural!.height) * 100}%`,
          }
        : undefined;

    const sourceName = item.sourceNameQngu || item.sourceNameHnom;
    // Một chữ có thể có nhiều vùng trên cùng một ảnh: đường dẫn mang cả mã vùng
    // để trang /media làm nổi đúng vùng đang xem.
    const mediaParams = new URLSearchParams();
    if (item.imageId != null) {
        mediaParams.set('image', String(item.imageId));
    }
    if (item.entityId != null) {
        mediaParams.set('entity', String(item.entityId));
    }
    if (item.markId != null) {
        mediaParams.set('mark', String(item.markId));
    }
    const mediaHref = item.imageId != null ? `/media?${mediaParams.toString()}` : undefined;

    const frame = (
        <span className="entity-evidence__stage">
            {source ? (
                <>
                    <img
                        ref={imageRef}
                        className={`entity-evidence__image${cropped ? ' entity-evidence__image--crop' : ''}`}
                        src={source}
                        alt={sourceName ? t('evidence.alt', { name: sourceName }) : t('evidence.altIndex', { index: index + 1 })}
                        loading="lazy"
                        onLoad={event =>
                            setNatural({
                                width: event.currentTarget.naturalWidth,
                                height: event.currentTarget.naturalHeight,
                            })
                        }
                    />
                    {!cropped && markStyle && <span className="entity-evidence__mark" style={markStyle} />}
                </>
            ) : (
                <span className="entity-evidence__missing">{t('evidence.noImage')}</span>
            )}
        </span>
    );

    return (
        <figure className="entity-evidence">
            {mediaHref ? (
                <Link className="entity-evidence__frame" href={mediaHref} title={t('evidence.viewOriginalTitle')}>
                    {frame}
                </Link>
            ) : (
                <span className="entity-evidence__frame">{frame}</span>
            )}

            <figcaption className="entity-evidence__caption small text-secondary">
                <span>{sourceName || t('evidence.unknownSource')}</span>
                {item.page != null && <span>{t('entity.examplePage', { page: item.page })}</span>}
                {mediaHref && (
                    <>
                        {' · '}
                        <Link href={mediaHref}>{t('evidence.viewOriginal')}</Link>
                    </>
                )}
            </figcaption>
        </figure>
    );
}

/** Danh sách dẫn chứng hình ảnh của một thực thể. */
export default function EntityEvidence({ items }: { items?: ImageEvidence[] }) {
    const list = (items ?? []).filter(
        (item): item is ImageEvidence => item != null && (item.link != null || item.cropLink != null),
    );
    if (list.length === 0) {
        return null;
    }

    return (
        <div className="entity-evidence-grid">
            {list.map((item, index) => (
                <EvidenceItem key={`${item.imageId ?? item.link ?? 'img'}-${index}`} item={item} index={index} />
            ))}
        </div>
    );
}
