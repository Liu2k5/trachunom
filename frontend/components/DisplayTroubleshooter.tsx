'use client';

import { useEffect, useState } from 'react';
import { CJK_EXT_LEVELS, CJK_LEVEL_SAMPLES, getCjkLevel, setCjkLevel } from '@/lib/cjkSupport';
import type { CjkExtLevel } from '@/lib/cjkSupport';

/**
 * Công cụ kiểm tra khả năng hiển thị chữ Hán của trình duyệt/font, tương đương
 * `DisplayTroubleshooter` bản Vaadin: người dùng chọn mức mở rộng CJK cao nhất
 * mà mình thấy được, lựa chọn lưu trong cookie `cjkExt`.
 */
export default function DisplayTroubleshooter({ onClose }: { onClose: () => void }) {
    const [level, setLevel] = useState<CjkExtLevel>('J');

    useEffect(() => {
        setLevel(getCjkLevel());
    }, []);

    const apply = () => {
        setCjkLevel(level);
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
                                Mỗi dòng dưới đây là vài chữ mẫu của một mức mã hoá. Ô nào hiện thành ô trống
                                (hoặc hình vuông rỗng) nghĩa là font hiện tại không có chữ đó.
                            </p>

                            <div className="row g-2 mb-3">
                                {CJK_LEVEL_SAMPLES.map(item => (
                                    <div key={item.level} className="col-6 col-md-3">
                                        <div className="border rounded p-2 h-100">
                                            <div className="small text-secondary">{item.label}</div>
                                            <div className="nom-char-medium">{item.samples}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <p className="fw-semibold small mb-2">
                                Chọn phần mở rộng chữ Hán cao nhất bạn có thể thấy:
                            </p>
                            <div className="d-flex flex-wrap gap-3 mb-2">
                                {(['0', ...CJK_EXT_LEVELS] as CjkExtLevel[]).map(value => (
                                    <div key={value} className="form-check">
                                        <input
                                            className="form-check-input"
                                            type="radio"
                                            name="cjkExt"
                                            id={`cjk-ext-${value}`}
                                            value={value}
                                            checked={level === value}
                                            onChange={() => setLevel(value)}
                                        />
                                        <label className="form-check-label" htmlFor={`cjk-ext-${value}`}>
                                            {value === '0' ? 'Cơ bản' : value}
                                        </label>
                                    </div>
                                ))}
                            </div>
                            <p className="small text-secondary mb-0">
                                Chữ nằm ngoài mức đã chọn sẽ được vẽ lại từ các bộ thay vì dùng ký tự có sẵn.
                            </p>
                        </div>
                        <div className="modal-footer">
                            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
                                Đóng
                            </button>
                            <button type="button" className="btn btn-primary" onClick={apply}>
                                Lưu lựa chọn này
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <div className="modal-backdrop show" />
        </>
    );
}
