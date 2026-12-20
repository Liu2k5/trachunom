'use client';

import { useEffect, useState } from 'react';
import { CJK_LEVEL_SAMPLES, getCjkLevel, setCjkLevel } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';
import { useI18n } from '@/components/I18nProvider';

/**
 * Công cụ kiểm tra khả năng hiển thị chữ Hán của trình duyệt/font, tương đương
 * `DisplayTroubleshooter` bản Vaadin: mỗi dòng là vài chữ mẫu của một mức mã hoá;
 * bấm vào mẫu nào là chọn luôn mức đó (lưu trong cookie `cjkExt`).
 */
export default function DisplayTroubleshooter({ onClose }: { onClose: () => void }) {
    const [level, setLevel] = useState<CjkExtLevel>('J');
    const { t } = useI18n();

    useEffect(() => {
        setLevel(getCjkLevel());
    }, []);

    const choose = (value: CjkExtLevel) => {
        setLevel(value);
        setCjkLevel(value);
        onClose();
    };

    return (
        <>
            <div className="modal d-block" tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('trouble.ariaLabel')}>
                <div className="modal-dialog modal-lg modal-dialog-centered">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5 className="modal-title">{t('trouble.title')}</h5>
                            <button type="button" className="btn-close" aria-label={t('trouble.close')} onClick={onClose} />
                        </div>
                        <div className="modal-body">
                            <p className="small text-secondary">{t('trouble.intro')}</p>

                            <div className="row g-2">
                                {CJK_LEVEL_SAMPLES.map(item => (
                                    <div key={item.level} className="col-6 col-md-3">
                                        <div
                                            role="button"
                                            tabIndex={0}
                                            className={`cjk-sample h-100${
                                                item.level === level ? ' cjk-sample--active' : ''
                                            }`}
                                            title={t('trouble.pickTitle', { label: item.level === '0' ? t('trouble.basic') : item.label })}
                                            onClick={() => choose(item.level)}
                                            onKeyDown={event => {
                                                if (event.key === 'Enter' || event.key === ' ') {
                                                    event.preventDefault();
                                                    choose(item.level);
                                                }
                                            }}
                                        >
                                            <div className="small text-secondary">
                                                {item.level === '0' ? t('trouble.basic') : item.label}
                                            </div>
                                            <div className="nom-char-medium">{item.samples}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="modal-backdrop show" />
        </>
    );
}
