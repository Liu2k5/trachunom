'use client';

import { useEffect, useState } from 'react';
import { CJK_LEVEL_SAMPLES, getCjkLevel, setCjkLevel } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';

/**
 * Công cụ kiểm tra khả năng hiển thị chữ Hán của trình duyệt/font, tương đương
 * `DisplayTroubleshooter` bản Vaadin: mỗi dòng là vài chữ mẫu của một mức mã hoá;
 * bấm vào mẫu nào là chọn luôn mức đó (lưu trong cookie `cjkExt`).
 */
export default function DisplayTroubleshooter({ onClose }: { onClose: () => void }) {
    const [level, setLevel] = useState<CjkExtLevel>('J');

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
            <div className="modal d-block" tabIndex={-1} role="dialog" aria-modal="true" aria-label="Kiểm tra hiển thị chữ">
                <div className="modal-dialog modal-lg modal-dialog-centered">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5 className="modal-title">Kiểm tra hiển thị chữ Hán</h5>
                            <button type="button" className="btn-close" aria-label="Đóng" onClick={onClose} />
                        </div>
                        <div className="modal-body">
                            <p className="small text-secondary">
                                Mỗi ô dưới đây là vài chữ mẫu của một mức mã hoá. Ô nào hiện thành ô trống
                                (hoặc hình vuông rỗng) nghĩa là font hiện tại không có chữ đó. Bấm vào ô có
                                mức cao nhất bạn vẫn đọc được — mức đó sẽ được ghi nhớ.
                            </p>

                            <div className="row g-2">
                                {CJK_LEVEL_SAMPLES.map(item => (
                                    <div key={item.level} className="col-6 col-md-3">
                                        <div
                                            role="button"
                                            tabIndex={0}
                                            className={`cjk-sample h-100${
                                                item.level === level ? ' cjk-sample--active' : ''
                                            }`}
                                            title={`Chọn ${item.label}`}
                                            onClick={() => choose(item.level)}
                                            onKeyDown={event => {
                                                if (event.key === 'Enter' || event.key === ' ') {
                                                    event.preventDefault();
                                                    choose(item.level);
                                                }
                                            }}
                                        >
                                            <div className="small text-secondary">{item.label}</div>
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
