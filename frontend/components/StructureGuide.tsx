'use client';

import {useState} from 'react';
import {useI18n} from '@/components/I18nProvider';
import {IDS_OPERATOR_KEY} from '@/lib/i18n';

const OPERATORS = ['⿰', '⿱', '⿲', '⿳', '⿴', '⿵', '⿶', '⿷', '⿸', '⿹', '⿺', '⿼', '⿽', '⿻'];

/**
 * Nút "Hướng dẫn đọc" bên phải tiêu đề mục Cấu tạo.
 * Mở ra bảng giải thích ký tự bao, màu phân loại bộ và cách đọc xâu IDS.
 */
export default function StructureGuide({operator, ids}: {operator?: string; ids?: string}) {
    const [open, setOpen] = useState(false);
    const {t} = useI18n();
    const operatorMeaning = operator && IDS_OPERATOR_KEY[operator] ? t(IDS_OPERATOR_KEY[operator]) : undefined;

    return (
        <>
            <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                aria-expanded={open}
                onClick={() => setOpen(value => !value)}
            >
                {open ? t('guide.hide') : t('guide.show')}
            </button>

            {open && (
                <div className="structure-guide__panel card">
                    <div className="card-body py-3">
                        <p className="mb-2 small">{t('guide.about')}</p>

                        {(operator || ids) && (
                            <p className="mb-2 small">
                                {operator && (
                                    <>
                                        {t('guide.operatorPrefix')}{' '}
                                        <span className="nom-char-medium">{operator}</span>
                                        {operatorMeaning ? ` (${operatorMeaning})` : ''}.{' '}
                                    </>
                                )}
                                {ids && (
                                    <>
                                        {t('guide.idsPrefix')} <code className="nom-ids">{ids}</code>
                                    </>
                                )}
                            </p>
                        )}

                        <p className="mb-1 small fw-semibold">{t('guide.colorsTitle')}</p>
                        <ul className="list-unstyled small mb-3">
                            <li>
                                <span className="structure-guide__swatch structure-guide__swatch--semantic" />
                                {t('guide.semantic')}
                            </li>
                            <li>
                                <span className="structure-guide__swatch structure-guide__swatch--phonetic" />
                                {t('guide.phonetic')}
                            </li>
                            <li>
                                <span className="structure-guide__swatch structure-guide__swatch--other" />
                                {t('guide.other')}
                            </li>
                        </ul>

                        <p className="mb-1 small fw-semibold">{t('guide.readingTitle')}</p>
                        <p className="text-secondary small mb-2">{t('guide.readingText')}</p>
                        <div className="structure-guide__operators">
                            {OPERATORS.map(symbol => (
                                <div key={symbol} className="structure-guide__operator">
                                    <span className="nom-char-medium">{symbol}</span>
                                    <span className="small text-secondary">
                                        {IDS_OPERATOR_KEY[symbol] ? t(IDS_OPERATOR_KEY[symbol]) : ''}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
