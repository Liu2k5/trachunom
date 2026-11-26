'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ADMIN_RESOURCES } from '@/lib/adminResources';
import type { AdminField, AdminLookups, AdminResource, AdminRow } from '@/lib/adminResources';

const SEARCH_DEBOUNCE_MS = 300;

type Draft = Record<string, string | boolean>;

/** Đọc giá trị của một trường, đi theo `field.path` nếu có (ví dụ `radical.id`). */
function valueOf(row: AdminRow | null | undefined, field: AdminField): unknown {
    if (!row) {
        return undefined;
    }
    const path = field.path ?? field.key;
    return path.split('.').reduce<unknown>((current, key) => {
        if (current == null || typeof current !== 'object') {
            return undefined;
        }
        return (current as AdminRow)[key];
    }, row);
}

/** Chuyển một dòng dữ liệu thành giá trị cho biểu mẫu. */
function toDraft(resource: AdminResource, row?: AdminRow | null): Draft {
    const draft: Draft = {};
    resource.fields.forEach(field => {
        const value = valueOf(row, field);
        if (field.type === 'checkbox') {
            draft[field.key] = value === true;
        } else if (value == null) {
            draft[field.key] = '';
        } else {
            draft[field.key] = String(value);
        }
    });
    return draft;
}

/** Chuyển biểu mẫu thành JSON gửi lên backend. */
function toPayload(resource: AdminResource, draft: Draft, creating: boolean): AdminRow {
    const payload: AdminRow = {};
    resource.fields.forEach(field => {
        if (field.idField && creating && !field.alwaysEditable) {
            return;
        }
        const value = draft[field.key];
        if (field.type === 'checkbox') {
            payload[field.key] = value === true;
            return;
        }
        const text = typeof value === 'string' ? value.trim() : '';
        if (field.type === 'number') {
            payload[field.key] = text === '' ? null : Number(text);
            return;
        }
        payload[field.key] = text === '' ? null : text;
    });
    return payload;
}

/** Giá trị khóa chính của một dòng, dùng cho đường dẫn sửa/xoá. */
function idOf(resource: AdminResource, row?: AdminRow | null): string | null {
    const idField = resource.fields.find(field => field.idField);
    const key = idField?.key ?? 'id';
    const value = row?.[key];
    return value == null ? null : String(value);
}

function formatCell(value: unknown): string {
    if (value == null || value === '') {
        return '—';
    }
    if (typeof value === 'boolean') {
        return value ? '✔' : '—';
    }
    if (typeof value === 'object') {
        return JSON.stringify(value);
    }
    return String(value);
}

/**
 * Bảng điều khiển quản lý từ điển: mỗi tab là một tài nguyên (ký tự, thực thể,
 * cấu tạo, nguồn…) với danh sách tìm kiếm được và biểu mẫu thêm/sửa/xoá.
 * Dữ liệu đi qua REST API của backend (`/api/admin/...`).
 */
export default function DictionaryAdmin() {
    const [activeKey, setActiveKey] = useState(ADMIN_RESOURCES[0].key);
    const [lookups, setLookups] = useState<AdminLookups>({});
    const [rows, setRows] = useState<AdminRow[]>([]);
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [selected, setSelected] = useState<AdminRow | null>(null);
    const [draft, setDraft] = useState<Draft>({});
    const [creating, setCreating] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const resource = useMemo(
        () => ADMIN_RESOURCES.find(item => item.key === activeKey) ?? ADMIN_RESOURCES[0],
        [activeKey],
    );

    // Nạp dữ liệu cho các ô chọn một lần
    useEffect(() => {
        fetch('/api/admin/lookups')
            .then(response => (response.ok ? (response.json() as Promise<AdminLookups>) : {}))
            .then(setLookups)
            .catch(() => setLookups({}));
    }, []);

    const loadRows = useCallback(async (target: AdminResource, search: string) => {
        setLoading(true);
        setError('');
        try {
            const response = await fetch(
                `/api/admin/${target.key}?q=${encodeURIComponent(search.trim())}&limit=200`,
            );
            if (!response.ok) {
                throw new Error(`Backend trả về ${response.status}`);
            }
            const data = (await response.json()) as AdminRow[];
            setRows((data ?? []).filter(row => row != null));
        } catch (cause) {
            setRows([]);
            setError(cause instanceof Error ? cause.message : 'Không tải được danh sách');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        setSelected(null);
        setCreating(false);
        setDraft(toDraft(resource));
        setMessage('');
        const timer = window.setTimeout(() => {
            void loadRows(resource, query);
        }, SEARCH_DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [resource, query, loadRows]);

    const selectRow = (row: AdminRow) => {
        setSelected(row);
        setCreating(false);
        setDraft(toDraft(resource, row));
        setMessage('');
    };

    const startCreate = () => {
        setSelected(null);
        setCreating(true);
        setDraft(toDraft(resource));
        setMessage('');
    };

    const save = async () => {
        setSaving(true);
        setMessage('');
        setError('');
        try {
            const id = creating ? null : idOf(resource, selected);
            const url = creating || id == null
                ? `/api/admin/${resource.key}`
                : `/api/admin/${resource.key}/${encodeURIComponent(id)}`;
            const response = await fetch(url, {
                method: creating || id == null ? 'POST' : 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(toPayload(resource, draft, creating)),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            setMessage(creating ? 'Đã thêm bản ghi mới.' : 'Đã lưu thay đổi.');
            setCreating(false);
            await loadRows(resource, query);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Không lưu được');
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        const id = idOf(resource, selected);
        if (id == null) {
            return;
        }
        if (!window.confirm(`Xoá bản ghi ${id}?`)) {
            return;
        }
        setSaving(true);
        setMessage('');
        setError('');
        try {
            const response = await fetch(`/api/admin/${resource.key}/${encodeURIComponent(id)}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error(`Backend trả về ${response.status}`);
            }
            setSelected(null);
            setDraft(toDraft(resource));
            setMessage('Đã xoá bản ghi.');
            await loadRows(resource, query);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Không xoá được');
        } finally {
            setSaving(false);
        }
    };

    const renderField = (field: AdminField) => {
        const value = draft[field.key];
        const disabled = saving || (field.idField && !creating && !field.alwaysEditable);
        const id = `admin-${resource.key}-${field.key}`;

        if (field.type === 'checkbox') {
            return (
                <div key={field.key} className="form-check mb-2">
                    <input
                        id={id}
                        className="form-check-input"
                        type="checkbox"
                        checked={value === true}
                        disabled={saving}
                        onChange={event =>
                            setDraft(previous => ({ ...previous, [field.key]: event.target.checked }))
                        }
                    />
                    <label className="form-check-label" htmlFor={id}>
                        {field.label}
                    </label>
                </div>
            );
        }

        if (field.type === 'select') {
            const options = (field.optionsKey ? lookups[field.optionsKey] : undefined) ?? [];
            return (
                <div key={field.key} className="mb-2">
                    <label className="form-label small mb-1" htmlFor={id}>
                        {field.label}
                    </label>
                    <select
                        id={id}
                        className="form-select form-select-sm"
                        value={typeof value === 'string' ? value : ''}
                        disabled={disabled}
                        onChange={event =>
                            setDraft(previous => ({ ...previous, [field.key]: event.target.value }))
                        }
                    >
                        <option value="">— (không đặt) —</option>
                        {options.map(option => (
                            <option key={option.id} value={option.id}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>
            );
        }

        if (field.type === 'textarea') {
            return (
                <div key={field.key} className="mb-2">
                    <label className="form-label small mb-1" htmlFor={id}>
                        {field.label}
                    </label>
                    <textarea
                        id={id}
                        className="form-control form-control-sm"
                        rows={2}
                        value={typeof value === 'string' ? value : ''}
                        disabled={disabled}
                        onChange={event =>
                            setDraft(previous => ({ ...previous, [field.key]: event.target.value }))
                        }
                    />
                </div>
            );
        }

        return (
            <div key={field.key} className="mb-2">
                <label className="form-label small mb-1" htmlFor={id}>
                    {field.label}
                </label>
                <input
                    id={id}
                    className="form-control form-control-sm"
                    type={field.type === 'number' ? 'number' : 'text'}
                    value={typeof value === 'string' ? value : ''}
                    placeholder={field.placeholder}
                    disabled={disabled}
                    onChange={event =>
                        setDraft(previous => ({ ...previous, [field.key]: event.target.value }))
                    }
                />
            </div>
        );
    };

    const editable = creating || selected != null;

    return (
        <div className="dictionary-admin">
            <ul className="nav nav-tabs flex-wrap mb-3">
                {ADMIN_RESOURCES.map(item => (
                    <li key={item.key} className="nav-item">
                        <button
                            type="button"
                            className={`nav-link${item.key === resource.key ? ' active' : ''}`}
                            onClick={() => {
                                setQuery('');
                                setActiveKey(item.key);
                            }}
                        >
                            {item.label}
                        </button>
                    </li>
                ))}
            </ul>

            {(error || message) && (
                <div className={`alert py-2 ${error ? 'alert-danger' : 'alert-success'}`}>
                    {error || message}
                </div>
            )}

            <div className="row g-3">
                <div className="col-12 col-lg-7">
                    <div className="d-flex flex-wrap align-items-end gap-2 mb-2">
                        <div className="flex-grow-1" style={{ minWidth: '16rem' }}>
                            <label className="form-label small mb-1" htmlFor="admin-search">
                                Tìm trong “{resource.label}”
                            </label>
                            <input
                                id="admin-search"
                                className="form-control form-control-sm"
                                placeholder={resource.searchPlaceholder ?? 'Nhập để tìm…'}
                                value={query}
                                onChange={event => setQuery(event.target.value)}
                            />
                        </div>
                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={startCreate}>
                            + Thêm mới
                        </button>
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => void loadRows(resource, query)}
                            disabled={loading}
                        >
                            Tải lại
                        </button>
                    </div>

                    {resource.hint && <div className="form-text mb-2">{resource.hint}</div>}

                    <div className="table-responsive" style={{ maxHeight: '32rem', overflowY: 'auto' }}>
                        <table className="table table-sm table-hover align-middle mb-0">
                            <thead className="table-light sticky-top">
                                <tr>
                                    {resource.columns.map(column => (
                                        <th key={column} scope="col">
                                            {column}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading && (
                                    <tr>
                                        <td colSpan={resource.columns.length} className="text-secondary">
                                            Đang tải…
                                        </td>
                                    </tr>
                                )}
                                {!loading && rows.length === 0 && (
                                    <tr>
                                        <td colSpan={resource.columns.length} className="text-secondary">
                                            Không có bản ghi nào.
                                        </td>
                                    </tr>
                                )}
                                {!loading &&
                                    rows.map((row, index) => {
                                        const id = idOf(resource, row);
                                        const active = selected != null && id != null && idOf(resource, selected) === id;
                                        return (
                                            <tr
                                                key={id ?? index}
                                                role="button"
                                                className={active ? 'table-primary' : undefined}
                                                onClick={() => selectRow(row)}
                                            >
                                                {resource.columns.map(column => (
                                                    <td key={column} className="text-nowrap">
                                                        {column === 'characterString' || column === 'hnomString' ? (
                                                            <span className="nom-char-medium">{formatCell(row[column])}</span>
                                                        ) : (
                                                            formatCell(row[column])
                                                        )}
                                                    </td>
                                                ))}
                                            </tr>
                                        );
                                    })}
                            </tbody>
                        </table>
                    </div>
                    <div className="small text-secondary mt-1">{rows.length} bản ghi</div>
                </div>

                <div className="col-12 col-lg-5">
                    <div className="border rounded p-3 h-100">
                        <h2 className="h6 mb-1">
                            {creating ? `Thêm ${resource.label.toLowerCase()}` : selected ? `Sửa ${resource.label.toLowerCase()}` : 'Chọn một bản ghi'}
                        </h2>
                        <p className="small text-secondary mb-3">
                            {editable
                                ? 'Sửa các trường rồi bấm Lưu. Bấm Xoá để bỏ bản ghi khỏi từ điển.'
                                : 'Bấm một dòng trong bảng để sửa, hoặc bấm “Thêm mới”.'}
                        </p>

                        {editable && (
                            <form
                                onSubmit={event => {
                                    event.preventDefault();
                                    void save();
                                }}
                            >
                                {resource.fields.map(renderField)}
                                <div className="d-flex gap-2 mt-3">
                                    <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
                                        {saving ? 'Đang lưu…' : 'Lưu'}
                                    </button>
                                    {!creating && selected != null && (
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-danger"
                                            onClick={() => void remove()}
                                            disabled={saving}
                                        >
                                            Xoá
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => {
                                            setCreating(false);
                                            setSelected(null);
                                            setDraft(toDraft(resource));
                                            setMessage('');
                                        }}
                                        disabled={saving}
                                    >
                                        Bỏ chọn
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
