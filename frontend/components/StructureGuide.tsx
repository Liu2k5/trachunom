'use client';

import {useState} from 'react';

/** Ý nghĩa các ký tự bao (IDS operator). */
const OPERATORS: [string, string][] = [
    ['⿰', 'trái | phải'],
    ['⿱', 'trên / dưới'],
    ['⿲', 'trái | giữa | phải'],
    ['⿳', 'trên / giữa / dưới'],
    ['⿴', 'bao quanh'],
    ['⿵', 'bao phía trên'],
    ['⿶', 'bao phía dưới'],
    ['⿷', 'bao bên trái'],
    ['⿸', 'bao trên–trái'],
    ['⿹', 'bao trên–phải'],
    ['⿺', 'bao dưới–trái'],
    ['⿼', 'bao bên phải'],
    ['⿽', 'bao dưới–phải'],
    ['⿻', 'chồng lên nhau'],
];

/**
 * Nút "Hướng dẫn đọc" bên phải tiêu đề mục Cấu tạo.
 * Mở ra bảng giải thích ký tự bao, màu phân loại bộ và cách đọc xâu IDS.
 */
export default function StructureGuide({operator, ids}: {operator?: string; ids?: string}) {
    const [open, setOpen] = useState(false);
    const operatorMeaning = OPERATORS.find(([symbol]) => symbol === operator)?.[1];

    return (
        <>
            <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                aria-expanded={open}
                onClick={() => setOpen(value => !value)}
            >
                {open ? 'Ẩn hướng dẫn' : 'Hướng dẫn đọc'}
            </button>

            {open && (
                <div className="structure-guide__panel card">
                    <div className="card-body py-3">
                        <p className="mb-2 small">
                            Mỗi ô trong sơ đồ là một bộ. Ô trên cùng là cả chữ; các ô bên dưới là những bộ
                            tạo nên nó, xếp theo đúng vị trí mà <em>ký tự bao</em> quy định.
                        </p>

                        {(operator || ids) && (
                            <p className="mb-2 small">
                                {operator && (
                                    <>
                                        Ký tự bao của chữ này: <span className="nom-char-medium">{operator}</span>
                                        {operatorMeaning ? ` (${operatorMeaning})` : ''}.{' '}
                                    </>
                                )}
                                {ids && (
                                    <>
                                        Xâu mô tả tự hình (IDS): <code className="nom-ids">{ids}</code>
                                    </>
                                )}
                            </p>
                        )}

                        <p className="mb-1 small fw-semibold">Màu trong sơ đồ</p>
                        <ul className="list-unstyled small mb-3">
                            <li>
                                <span className="structure-guide__swatch structure-guide__swatch--semantic" />
                                Hình bàng — bộ gợi nghĩa
                            </li>
                            <li>
                                <span className="structure-guide__swatch structure-guide__swatch--phonetic" />
                                Thanh bàng — bộ gợi âm
                            </li>
                            <li>
                                <span className="structure-guide__swatch structure-guide__swatch--other" />
                                Bộ khác
                            </li>
                        </ul>

                        <p className="mb-1 small fw-semibold">Cách đọc ký tự bao</p>
                        <p className="text-secondary small mb-2">
                            Đọc theo thứ tự tiền tố: ký tự bao đứng trước, rồi lần lượt các bộ theo đúng
                            vị trí. Ví dụ <code>⿰A B</code> là chữ ghép A ở bên trái và B ở bên phải;
                            {' '}<code>⿱A B</code> là A ở trên, B ở dưới.
                        </p>
                        <div className="structure-guide__operators">
                            {OPERATORS.map(([symbol, meaning]) => (
                                <div key={symbol} className="structure-guide__operator">
                                    <span className="nom-char-medium">{symbol}</span>
                                    <span className="small text-secondary">{meaning}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
