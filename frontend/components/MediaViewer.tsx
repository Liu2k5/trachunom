/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/components/I18nProvider';
import type { MediaImage, MediaMark } from '@/lib/types';

type NaturalSize = { width: number; height: number };

/**
 * Trang xem ảnh gốc của một trang tư liệu (`/media`): hiển thị toàn bộ ảnh,
 * khoanh các vùng đã đánh dấu và làm nổi vùng của thực thể đang xem, kèm bảng
 * toạ độ để đối chiếu.
 */
export default function MediaViewer({
    imageId,
    entityId,
    markId,
}: {
    imageId?: string;
    entityId?: string;
    /** Mã vùng đánh dấu cần làm nổi (khi một chữ có nhiều vùng trên cùng ảnh). */
    markId?: string;
}) {
    const { t } = useI18n();
    const [image, setImage] = useState<MediaImage | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [natural, setNatural] = useState<NaturalSize>();
    const [showAll, setShowAll] = useState(true);
    const imageRef = useRef<HTMLImageElement>(null);

    useEffect(() => {
        if (!imageId) {
            setImage(null);
            return;
        }
        let cancelled = false;
        setLoading(true);
        setError('');
        fetch(`/api/media/images/${encodeURIComponent(imageId)}`)
            .then(async response => {
                if (!response.ok) {
                    throw new Error(t('media.loadError'));
                }
                return (await response.json()) as MediaImage;
            })
            .then(data => {
                if (!cancelled) {
                    setImage(data);
                }
            })
            .catch(cause => {
                if (!cancelled) {
                    setImage(null);
                    setError(cause instanceof Error ? cause.message : t('media.loadError'));
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [imageId, t]);

    // Ảnh trong cache có thể tải xong trước khi React gắn onLoad
    useEffect(() => {
        const element = imageRef.current;
        if (element && element.complete && element.naturalWidth > 0) {
            setNatural({ width: element.naturalWidth, height: element.naturalHeight });
        }
    }, [image?.link]);

    const marks = (image?.marks ?? []).filter((mark): mark is MediaMark => mark != null);
    // Ưu tiên đúng vùng được bấm từ trang thực thể, sau đó mới tới vùng đầu tiên
    // của thực thể đó (trường hợp một chữ có nhiều vùng trên ảnh).
    const activeMark =
        marks.find(mark => markId != null && String(mark.id) === markId) ??
        marks.find(mark => entityId != null && String(mark.entityId) === entityId);
    const visibleMarks = showAll ? marks : marks.filter(mark => mark === activeMark);

    const hasNatural = natural != null && natural.width > 0 && natural.height > 0;
    const rectStyle = (mark: MediaMark) =>
        hasNatural && mark.x != null && mark.y != null && mark.width != null && mark.height != null
            ? {
                  left: `${(mark.x / natural!.width) * 100}%`,
                  top: `${(mark.y / natural!.height) * 100}%`,
                  width: `${(mark.width / natural!.width) * 100}%`,
                  height: `${(mark.height / natural!.height) * 100}%`,
              }
            : undefined;

    const sourceName = image?.sourceNameQngu || image?.sourceNameHnom;

    if (!imageId) {
        return <div className="alert alert-secondary">{t('media.missingId')}</div>;
    }

    return (
        <div className="media-viewer">
            <header className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
                <div>
                    <h1 className="h4 mb-1">{t('media.heading')}</h1>
                    <p className="small text-secondary mb-0">
                        {sourceName || t('media.unknownSource')}
                        {image?.page != null ? t('media.pageSuffix', { page: image.page }) : ''}
                        {image?.id != null ? t('media.imageSuffix', { id: image.id }) : ''}
                    </p>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2">
                    <Link className="btn btn-sm btn-outline-secondary" href="/">
                        {t('media.backHome')}
                    </Link>
                    {activeMark?.entityId != null && (
                        <Link className="btn btn-sm btn-primary" href={`/entity/${activeMark.entityId}`}>
                            {t('media.backEntity', { id: activeMark.entityId })}
                        </Link>
                    )}
                </div>
            </header>

            {loading && <p className="text-secondary">{t('media.loading')}</p>}
            {error && <div className="alert alert-danger py-2">{error}</div>}

            {image && (
                <div className="row g-3">
                    <div className="col-12 col-lg-8">
                        <div className="media-viewer__frame">
                            {image.link ? (
                                <span className="media-viewer__stage">
                                    <img
                                        ref={imageRef}
                                        className="media-viewer__image"
                                        src={image.link}
                                        alt={sourceName ? t('media.alt', { name: sourceName }) : t('media.altFallback')}
                                        onLoad={event =>
                                            setNatural({
                                                width: event.currentTarget.naturalWidth,
                                                height: event.currentTarget.naturalHeight,
                                            })
                                        }
                                    />
                                    {hasNatural &&
                                        visibleMarks.map((mark, index) => (
                                            <span
                                                key={`${mark.entityId}-${index}`}
                                                className={`media-viewer__mark${
                                                    mark === activeMark ? ' media-viewer__mark--active' : ''
                                                }`}
                                                style={rectStyle(mark)}
                                                title={mark.entityString}
                                            />
                                        ))}
                                </span>
                            ) : (
                                <p className="text-secondary mb-0 p-3">{t('media.noFile')}</p>
                            )}
                        </div>

                        <div className="d-flex flex-wrap align-items-center gap-3 mt-2 small text-secondary">
                            {natural && (
                                <span>
                                    {t('media.naturalSize', { width: natural.width, height: natural.height })}
                                </span>
                            )}
                            {marks.length > 0 && (
                                <div className="form-check mb-0">
                                    <input
                                        id="media-show-all"
                                        className="form-check-input"
                                        type="checkbox"
                                        checked={showAll}
                                        onChange={event => setShowAll(event.target.checked)}
                                    />
                                    <label className="form-check-label" htmlFor="media-show-all">
                                        {t('media.showAll', { count: marks.length })}
                                    </label>
                                </div>
                            )}
                            {image.link && (
                                <a href={image.link} target="_blank" rel="noreferrer">
                                    {t('media.openNewTab')}
                                </a>
                            )}
                        </div>
                    </div>

                    <div className="col-12 col-lg-4">
                        <div className="border rounded p-3 h-100">
                            <h2 className="h6 mb-1">{t('media.infoTitle')}</h2>
                            <dl className="small mb-3">
                                {image.fullNameQngu && (
                                    <>
                                        <dt className="fw-semibold">{t('media.fullName')}</dt>
                                        <dd>{image.fullNameQngu}</dd>
                                    </>
                                )}
                                {image.authorQngu && (
                                    <>
                                        <dt className="fw-semibold">{t('media.author')}</dt>
                                        <dd>{image.authorQngu}</dd>
                                    </>
                                )}
                                {image.writerQngu && (
                                    <>
                                        <dt className="fw-semibold">{t('media.writer')}</dt>
                                        <dd>{image.writerQngu}</dd>
                                    </>
                                )}
                                <dt className="fw-semibold">{t('media.page')}</dt>
                                <dd className="mb-0">{image.page ?? '—'}</dd>
                            </dl>

                            <h2 className="h6 mb-1">{t('media.selectedRegion')}</h2>
                            {activeMark ? (
                                <div className="small">
                                    <p className="mb-1">
                                        {t('media.charLabel')}{' '}
                                        {activeMark.entityId != null ? (
                                            <Link href={`/entity/${activeMark.entityId}`}>
                                                {activeMark.entityString || `#${activeMark.entityId}`}
                                            </Link>
                                        ) : (
                                            activeMark.entityString || '—'
                                        )}
                                    </p>
                                    <p className="mb-1 font-monospace">
                                        {t('media.coords', { x: activeMark.x ?? '—', y: activeMark.y ?? '—' })}
                                    </p>
                                    <p className="mb-1 font-monospace">
                                        {t('media.widthHeight', {
                                            width: activeMark.width ?? '—',
                                            height: activeMark.height ?? '—',
                                        })}
                                    </p>
                                    {activeMark.cropLink && (
                                        <span className="media-viewer__crop">
                                            <img src={activeMark.cropLink} alt={activeMark.entityString} />
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <p className="small text-secondary mb-0">{t('media.noRegionSelected')}</p>
                            )}

                            {marks.length > 0 && (
                                <>
                                    <h2 className="h6 mt-3 mb-1">{t('media.regions')}</h2>
                                    <div className="table-responsive" style={{ maxHeight: '20rem', overflowY: 'auto' }}>
                                        <table className="table table-sm align-middle mb-0">
                                            <thead className="table-light">
                                                <tr>
                                                    <th scope="col">{t('media.colChar')}</th>
                                                    <th scope="col">x</th>
                                                    <th scope="col">y</th>
                                                    <th scope="col">{t('media.colWidth')}</th>
                                                    <th scope="col">{t('media.colHeight')}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {marks.map((mark, index) => (
                                                    <tr
                                                        key={`${mark.entityId}-${index}`}
                                                        className={mark === activeMark ? 'table-primary' : undefined}
                                                    >
                                                        <td className="text-nowrap">
                                                            {mark.entityId != null ? (
                                                                <Link
                                                                    href={`/media?image=${image.id}&entity=${mark.entityId}&mark=${mark.id}`}
                                                                >
                                                                    {mark.entityString || `#${mark.entityId}`}
                                                                </Link>
                                                            ) : (
                                                                mark.entityString
                                                            )}
                                                        </td>
                                                        <td>{mark.x ?? '—'}</td>
                                                        <td>{mark.y ?? '—'}</td>
                                                        <td>{mark.width ?? '—'}</td>
                                                        <td>{mark.height ?? '—'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
