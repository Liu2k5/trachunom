'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { optionFromRow } from '@/lib/adminResources';
import type { AdminOption, AdminRow } from '@/lib/adminResources';

/** Số lựa chọn hiển thị tối đa trong danh sách xổ xuống. */
const MAX_VISIBLE = 100;
/** Thời gian chờ trước khi gọi API lọc từ xa. */
const REMOTE_DEBOUNCE_MS = 250;

/**
 * Bỏ dấu tiếng Việt và chuyển về chữ thường để lọc dễ hơn: gõ "thuy" vẫn khớp "thuỷ".
 */
function fold(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase();
}

/**
 * Ô chọn có thể gõ để lọc: danh sách lựa chọn được giữ lại nếu phần nhãn chứa
 * xâu vừa gõ. Với các bảng dài (`remotePath`), danh sách được lấy lại từ API
 * quản lý mỗi khi người dùng gõ.
 */
export default function FilterSelect({
    id,
    options,
    value,
    onChange,
    disabled,
    placeholder,
    remotePath,
    remoteKey,
    allowEmpty = true,
}: {
    id: string;
    options: AdminOption[];
    value: string;
    onChange: (id: string) => void;
    disabled?: boolean;
    placeholder?: string;
    /** Đường dẫn API quản lý để lọc từ xa, ví dụ `entities`. */
    remotePath?: string;
    /** Khóa dữ liệu dùng để dựng nhãn từ dòng trả về của API. */
    remoteKey?: string;
    allowEmpty?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [highlight, setHighlight] = useState(0);
    const [remoteOptions, setRemoteOptions] = useState<AdminOption[]>([]);
    // Nhãn của lựa chọn vừa bấm: giữ lại để không bị hiện "#id" khi danh sách từ xa đang tải lại
    const [chosen, setChosen] = useState<AdminOption | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    // Lọc từ xa: gọi API quản lý theo xâu vừa gõ (chờ một nhịp để không gọi liên tục)
    useEffect(() => {
        if (!remotePath || !remoteKey) {
            setRemoteOptions([]);
            return;
        }
        let cancelled = false;
        const timer = window.setTimeout(async () => {
            try {
                const response = await fetch(
                    `/api/admin/${remotePath}?q=${encodeURIComponent(query.trim())}&limit=${MAX_VISIBLE}`,
                );
                const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
                const mapped = (rows ?? [])
                    .map(row => optionFromRow(remoteKey, row))
                    .filter((option): option is AdminOption => option != null);
                if (!cancelled) {
                    setRemoteOptions(mapped);
                }
            } catch {
                if (!cancelled) {
                    setRemoteOptions([]);
                }
            }
        }, query.trim() ? REMOTE_DEBOUNCE_MS : 0);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [remotePath, remoteKey, query]);

    /**
     * Gộp danh sách có sẵn (lấy một lần cho cả biểu mẫu) với kết quả lọc từ xa.
     * Nhờ vậy nhãn của giá trị đang chọn vẫn hiện được kể cả khi bảng rất dài.
     * Các lựa chọn chưa có mô tả (giải nghĩa) được xếp lên đầu danh sách.
     */
    const merged = useMemo(() => {
        const map = new Map<string, AdminOption>();
        options.forEach(option => map.set(option.id, option));
        remoteOptions.forEach(option => map.set(option.id, option));
        return Array.from(map.values()).sort(
            (left, right) => Number(right.empty === true) - Number(left.empty === true),
        );
    }, [options, remoteOptions]);

    const selected = useMemo(() => merged.find(option => option.id === value), [merged, value]);

    // Giá trị đang lưu chưa có trong danh sách: tra riêng theo khóa để hiện được nhãn
    useEffect(() => {
        if (!remotePath || !remoteKey || !value || selected) {
            return;
        }
        let cancelled = false;
        fetch(`/api/admin/${remotePath}?q=${encodeURIComponent(value)}&limit=1`)
            .then(response => (response.ok ? (response.json() as Promise<AdminRow[]>) : []))
            .then(rows => {
                const option = rows && rows[0] ? optionFromRow(remoteKey, rows[0]) : null;
                if (!cancelled && option) {
                    setRemoteOptions(previous =>
                        previous.some(item => item.id === option.id) ? previous : [option, ...previous],
                    );
                }
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [remotePath, remoteKey, value, selected]);

    const filtered = useMemo(() => {
        const needle = fold(query.trim());
        if (!needle) {
            return merged.slice(0, MAX_VISIBLE);
        }
        return merged
            .filter(option => fold(option.search ?? option.label).includes(needle))
            .slice(0, MAX_VISIBLE);
    }, [merged, query]);

    // Đóng danh sách khi bấm ra ngoài
    useEffect(() => {
        if (!open) {
            return;
        }
        const handle = (event: MouseEvent) => {
            if (containerRef.current != null && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', handle);
        return () => document.removeEventListener('mousedown', handle);
    }, [open]);

    // Giữ mục đang chọn trong tầm nhìn khi di chuyển bằng bàn phím
    useEffect(() => {
        if (!open) {
            return;
        }
        const active = listRef.current?.querySelector<HTMLElement>('.filter-select__option--active');
        active?.scrollIntoView({ block: 'nearest' });
    }, [highlight, open]);

    const choose = (nextValue: string) => {
        const picked = merged.find(option => option.id === nextValue) ?? null;
        setChosen(picked);
        onChange(nextValue);
        setQuery('');
        setOpen(false);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
            setHighlight(current => Math.min(current + 1, Math.max(filtered.length - 1, 0)));
            return;
        }
        if (event.key === 'ArrowUp') {
            event.preventDefault();
            setHighlight(current => Math.max(current - 1, 0));
            return;
        }
        if (event.key === 'Enter') {
            if (open && filtered[highlight]) {
                event.preventDefault();
                choose(filtered[highlight].id);
            }
            return;
        }
        if (event.key === 'Escape') {
            setOpen(false);
            setQuery('');
        }
    };

    const selectedLabel =
        selected?.label ?? (chosen && chosen.id === value ? chosen.label : value ? `#${value}` : '');
    const displayValue = open ? query : selectedLabel;

    return (
        <div className="filter-select" ref={containerRef}>
            <div className="d-flex gap-1">
                <input
                    id={id}
                    className="form-control form-control-sm"
                    type="text"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={`${id}-list`}
                    placeholder={placeholder}
                    value={displayValue}
                    disabled={disabled}
                    onFocus={() => {
                        setOpen(true);
                        setQuery('');
                        setHighlight(0);
                    }}
                    onChange={event => {
                        setQuery(event.target.value);
                        setOpen(true);
                        setHighlight(0);
                    }}
                    onKeyDown={handleKeyDown}
                    onBlur={() => {
                        // Chờ một nhịp để cú bấm vào lựa chọn kịp xử lý
                        window.setTimeout(() => {
                            setOpen(false);
                            setQuery('');
                        }, 120);
                    }}
                />
                {allowEmpty && value && !disabled && (
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        title="Bỏ chọn"
                        onClick={() => choose('')}
                    >
                        ✕
                    </button>
                )}
            </div>

            {open && (
                <div className="filter-select__list" id={`${id}-list`} role="listbox" ref={listRef}>
                    {allowEmpty && query.trim() === '' && (
                        <button
                            type="button"
                            className="filter-select__option text-secondary"
                            onMouseDown={event => event.preventDefault()}
                            onClick={() => choose('')}
                        >
                            — (không đặt) —
                        </button>
                    )}
                    {filtered.map((option, index) => (
                        <button
                            key={option.id}
                            type="button"
                            role="option"
                            aria-selected={option.id === value}
                            className={`filter-select__option${index === highlight ? ' filter-select__option--active' : ''}${
                                option.id === value ? ' fw-semibold' : ''
                            }`}
                            title={option.label}
                            onMouseDown={event => event.preventDefault()}
                            onMouseEnter={() => setHighlight(index)}
                            onClick={() => choose(option.id)}
                        >
                            {option.label}
                        </button>
                    ))}
                    {filtered.length === 0 && (
                        <div className="px-2 py-1 small text-secondary">Không có lựa chọn phù hợp</div>
                    )}
                </div>
            )}
        </div>
    );
}
