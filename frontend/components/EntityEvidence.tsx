/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { ImageEvidence } from '@/lib/types';

type NaturalSize = { width: number; height: number };

/**
 * Một vùng dẫn chứng: ảnh gốc của trang tư liệu, khoanh vùng vị trí chữ được
 * đánh dấu. Bấm vào ảnh để xem ở cỡ lớn hơn (khung không giới hạn chiều cao).
 */
function EvidenceItem({ item, index }: { item: ImageEvidence; index: number }) {
    const [natural, setNatural] = useState<NaturalSize>();
    const [expanded, setExpanded] = useState(false);
    const imageRef = useRef<HTMLImageElement>(null);

    // Ảnh có thể đã tải xong trước khi React gắn sự kiện onLoad (ảnh trong cache):
    // đọc lại kích thước thật để vẫn vẽ được vùng đánh dấu.
    useEffect(() => {
        const image = imageRef.current;
        if (image && image.complete && image.naturalWidth > 0) {
            setNatural({ width: image.naturalWidth, height: image.naturalHeight });
        }
    }, [item.link]);

    const { x, y, width, height } = item;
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

    return (
        <figure className={`entity-evidence${expanded ? ' entity-evidence--expanded' : ''}`}>
            <button
                type="button"
                className="entity-evidence__frame"
                title={expanded ? 'Thu nhỏ ảnh' : 'Phóng to ảnh'}
                onClick={() => setExpanded(value => !value)}
            >
                {item.link ? (
                    <span className="entity-evidence__stage">
                        <img
                            ref={imageRef}
                            className="entity-evidence__image"
                            src={item.link}
                            alt={sourceName ? `Dẫn chứng: ${sourceName}` : `Dẫn chứng ${index + 1}`}
                            loading="lazy"
                            onLoad={event =>
                                setNatural({
                                    width: event.currentTarget.naturalWidth,
                                    height: event.currentTarget.naturalHeight,
                                })
                            }
                        />
                        {markStyle && <span className="entity-evidence__mark" style={markStyle} />}
                    </span>
                ) : (
                    <span className="entity-evidence__missing">Chưa có ảnh</span>
                )}
            </button>

            <figcaption className="entity-evidence__caption small text-secondary">
                <span>{sourceName || 'Nguồn không rõ'}</span>
                {item.page != null && <span> · tr. {item.page}</span>}
                {item.link && (
                    <>
                        {' · '}
                        <a href={item.link} target="_blank" rel="noreferrer">
                            Mở ảnh gốc
                        </a>
                    </>
                )}
            </figcaption>
        </figure>
    );
}

/** Danh sách dẫn chứng hình ảnh của một thực thể. */
export default function EntityEvidence({ items }: { items?: ImageEvidence[] }) {
    const list = (items ?? []).filter(
        (item): item is ImageEvidence => item != null && (item.link != null || item.imageId != null),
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
