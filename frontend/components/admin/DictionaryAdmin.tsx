'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import FilterSelect from '@/components/admin/FilterSelect';
import { ADMIN_RESOURCES, LOOKUP_PATHS } from '@/lib/adminResources';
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

/** Các trường tạo nên khóa của một bản ghi (khóa đơn hay khóa ghép). */
function keyFieldsOf(resource: AdminResource): string[] {
    if (resource.idFields && resource.idFields.length > 0) {
        return resource.idFields;
    }
    const idField = resource.fields.find(field => field.idField);
    return [idField?.key ?? 'id'];
}

/** Đường dẫn khóa của một dòng, dùng cho sửa/xoá (`/api/admin/{key}/{a}/{b}`). */
function idPath(resource: AdminResource, row?: AdminRow | null): string[] | null {
    if (!row) {
        return null;
    }
    const segments = keyFieldsOf(resource).map(key => row[key]);
    if (segments.some(value => value == null || value === '')) {
        return null;
    }
    return segments.map(value => String(value));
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

/** Nhãn hiển thị cho một thực thể trong danh sách của ví dụ. */
function entityLabel(entity: unknown, fallbackId: string): string {
    if (entity != null && typeof entity === 'object') {
        const row = entity as AdminRow;
        const text = `${row.hnomString == null ? '' : String(row.hnomString)} ${
            row.qnguString == null ? '' : String(row.qnguString)
        }`.trim();
        if (text) {
            return text;
        }
    }
    return `#${fallbackId}`;
}

/** Một thực thể trong mảng của ví dụ (thứ tự trong mảng chính là vị trí). */
type ExampleWordItem = { entityId: string; label: string };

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
    // Nhóm giải nghĩa nguồn gốc của ý nghĩa đang chọn (tab “Nhóm giải nghĩa”)
    const [originId, setOriginId] = useState('');
    const [originSaving, setOriginSaving] = useState(false);
    const [originStatus, setOriginStatus] = useState('');
    const [originFailed, setOriginFailed] = useState(false);
    // Mảng thực thể của ví dụ đang chọn (tab “Ví dụ”)
    const [words, setWords] = useState<ExampleWordItem[]>([]);
    const [wordsLoading, setWordsLoading] = useState(false);
    const [wordsSaving, setWordsSaving] = useState(false);
    const [wordsStatus, setWordsStatus] = useState('');
    const [wordsFailed, setWordsFailed] = useState(false);
    const [newWordEntity, setNewWordEntity] = useState('');
    const [dragIndex, setDragIndex] = useState<number | null>(null);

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

    // Khi chọn một nhóm giải nghĩa: nạp quan hệ gốc hiện tại của ý nghĩa đó
    useEffect(() => {
        setOriginId('');
        setOriginStatus('');
        setOriginFailed(false);
        if (resource.key !== 'meaning-explanations' || selected == null) {
            return;
        }
        const meaningId = selected.meaningId;
        if (meaningId == null) {
            return;
        }
        let cancelled = false;
        fetch(`/api/admin/meanings?q=${encodeURIComponent(String(meaningId))}&limit=1`)
            .then(response => (response.ok ? (response.json() as Promise<AdminRow[]>) : []))
            .then(rows => {
                const row = (rows ?? []).find(item => String(item.id) === String(meaningId)) ?? rows?.[0];
                if (!cancelled) {
                    setOriginId(row?.originId == null ? '' : String(row.originId));
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setOriginId('');
                }
            });
        return () => {
            cancelled = true;
        };
    }, [resource.key, selected]);

    /** Lưu nhóm giải nghĩa nguồn gốc cho ý nghĩa đang chọn. */
    const saveOrigin = async () => {
        const meaningId = selected?.meaningId;
        if (meaningId == null) {
            return;
        }
        setOriginSaving(true);
        setOriginStatus('');
        setOriginFailed(false);
        try {
            const response = await fetch(`/api/admin/meanings/${meaningId}/origin`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ originId: originId === '' ? null : Number(originId) }),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            setOriginStatus('Đã lưu quan hệ gốc.');
        } catch (cause) {
            setOriginFailed(true);
            setOriginStatus(cause instanceof Error ? cause.message : 'Không lưu được quan hệ gốc');
        } finally {
            setOriginSaving(false);
        }
    };

    const startCreate = () => {
        setSelected(null);
        setCreating(true);
        setDraft(toDraft(resource));
        setMessage('');
    };

    /** Nạp danh sách thực thể (đã sắp theo vị trí) của một ví dụ. */
    const loadWords = useCallback(async (exampleId: string) => {
        setWordsLoading(true);
        try {
            const response = await fetch(`/api/admin/examples?q=${encodeURIComponent(exampleId)}&limit=1`);
            const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
            const row = (rows ?? []).find(item => String(item.id) === exampleId) ?? rows?.[0];
            const list = Array.isArray(row?.exampleWords) ? (row?.exampleWords as AdminRow[]) : [];
            setWords(
                list
                    .filter(word => word != null && word.entityId != null)
                    .sort((left, right) => Number(left.position ?? 0) - Number(right.position ?? 0))
                    .map(word => ({
                        entityId: String(word.entityId),
                        label: entityLabel(word.entity, String(word.entityId)),
                    })),
            );
        } catch {
            setWords([]);
        } finally {
            setWordsLoading(false);
        }
    }, []);

    // Mỗi lần chọn một ví dụ khác: nạp lại mảng thực thể của ví dụ đó
    useEffect(() => {
        setWords([]);
        setWordsStatus('');
        setWordsFailed(false);
        setNewWordEntity('');
        if (resource.key !== 'examples' || selected == null || selected.id == null) {
            return;
        }
        void loadWords(String(selected.id));
    }, [resource.key, selected, loadWords]);

    /** Thêm một thực thể vào cuối mảng của ví dụ (cho phép lặp lại trong câu). */
    const addWord = async () => {
        if (!newWordEntity) {
            return;
        }
        let label = `#${newWordEntity}`;
        try {
            const response = await fetch(`/api/admin/entities?q=${encodeURIComponent(newWordEntity)}&limit=1`);
            const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
            label = entityLabel(rows?.[0], newWordEntity);
        } catch {
            // Giữ nhãn tạm nếu không đọc được thông tin thực thể
        }
        setWords(previous => [...previous, { entityId: newWordEntity, label }]);
        setNewWordEntity('');
        setWordsFailed(false);
        setWordsStatus('');
    };

    /** Bỏ một thực thể khỏi mảng (chưa ghi xuống cơ sở dữ liệu cho tới khi lưu). */
    const removeWord = (index: number) => {
        setWords(previous => previous.filter((_, current) => current !== index));
    };

    /** Đổi chỗ hai thực thể trong mảng (kéo thả). */
    const moveWord = (from: number, to: number) => {
        if (from === to) {
            return;
        }
        setWords(previous => {
            const next = [...previous];
            const [item] = next.splice(from, 1);
            next.splice(to, 0, item);
            return next;
        });
    };

    /** Ghi đè toàn bộ quan hệ thực thể của ví dụ theo đúng thứ tự trong mảng. */
    const saveWords = async () => {
        const exampleId = selected?.id;
        if (exampleId == null) {
            return;
        }
        setWordsSaving(true);
        setWordsStatus('');
        setWordsFailed(false);
        try {
            const response = await fetch(`/api/admin/examples/${exampleId}/words`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ entityIds: words.map(word => Number(word.entityId)) }),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string };
                throw new Error(payload.error || `Backend trả về ${response.status}`);
            }
            await loadWords(String(exampleId));
            setWordsStatus('Đã lưu thứ tự thực thể của ví dụ.');
        } catch (cause) {
            setWordsFailed(true);
            setWordsStatus(cause instanceof Error ? cause.message : 'Không lưu được danh sách thực thể');
        } finally {
            setWordsSaving(false);
        }
    };

    const save = async () => {
        setSaving(true);
        setMessage('');
        setError('');
        try {
            const segments = creating ? null : idPath(resource, selected);
            const url = creating || segments == null
                ? `/api/admin/${resource.key}`
                : `/api/admin/${resource.key}/${segments.map(encodeURIComponent).join('/')}`;
            const response = await fetch(url, {
                method: creating || segments == null ? 'POST' : 'PUT',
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
        const segments = idPath(resource, selected);
        if (segments == null) {
            return;
        }
        if (!window.confirm(`Xoá bản ghi ${segments.join(' - ')}?`)) {
            return;
        }
        setSaving(true);
        setMessage('');
        setError('');
        try {
            const response = await fetch(
                `/api/admin/${resource.key}/${segments.map(encodeURIComponent).join('/')}`,
                { method: 'DELETE' },
            );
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
        // Khóa tự tăng (id) thì không sửa; khóa ghép (bảng nối) vẫn sửa được —
        // backend sẽ xoá bản ghi cũ và tạo bản ghi theo khóa mới.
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
                    <FilterSelect
                        id={id}
                        options={options}
                        value={typeof value === 'string' ? value : ''}
                        disabled={disabled}
                        placeholder={field.label}
                        remotePath={field.optionsKey ? LOOKUP_PATHS[field.optionsKey] : undefined}
                        remoteKey={field.optionsKey}
                        onChange={next =>
                            setDraft(previous => ({ ...previous, [field.key]: next }))
                        }
                    />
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
                                        const path = idPath(resource, row);
                                        const active = selected != null && path != null
                                            && idPath(resource, selected)?.join('/') === path.join('/');
                                        return (
                                            <tr
                                                key={path?.join('-') ?? index}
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

                        {resource.key === 'meaning-explanations' && selected != null && (
                            <div className="border-top mt-3 pt-3">
                                <h3 className="h6 mb-1">Quan hệ gốc</h3>
                                <p className="small text-secondary mb-2">
                                    Chọn một nhóm giải nghĩa khác làm nguồn gốc cho nhóm này
                                    {selected.meaningId != null ? ` (#${selected.meaningId})` : ''}.
                                </p>
                                <FilterSelect
                                    id="admin-meaning-origin"
                                    options={lookups.meanings ?? []}
                                    value={originId}
                                    disabled={originSaving}
                                    placeholder="Chọn nhóm giải nghĩa gốc"
                                    remotePath="meanings"
                                    remoteKey="meanings"
                                    onChange={setOriginId}
                                />
                                <div className="d-flex align-items-center gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => void saveOrigin()}
                                        disabled={originSaving}
                                    >
                                        {originSaving ? 'Đang lưu…' : 'Lưu quan hệ gốc'}
                                    </button>
                                    {originStatus && (
                                        <span className={`small ${originFailed ? 'text-danger' : 'text-success'}`}>
                                            {originStatus}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        {resource.key === 'examples' && selected != null && (
                            <div className="border-top mt-3 pt-3">
                                <h3 className="h6 mb-1">Các thực thể trong ví dụ</h3>
                                <p className="small text-secondary mb-2">
                                    Kéo thả để đổi thứ tự, bấm ✕ để bỏ khỏi câu, chọn thực thể để thêm vào cuối.
                                    Khi lưu, vị trí được đánh lại từ 1 và thay thế dữ liệu cũ của ví dụ.
                                </p>

                                {wordsLoading ? (
                                    <span className="small text-secondary">Đang tải…</span>
                                ) : words.length === 0 ? (
                                    <p className="small text-secondary mb-2">Ví dụ này chưa có thực thể nào.</p>
                                ) : (
                                    <ol className="example-words">
                                        {words.map((word, index) => (
                                            <li
                                                key={`${word.entityId}-${index}`}
                                                className={`example-words__item${
                                                    dragIndex === index ? ' example-words__item--dragging' : ''
                                                }`}
                                                draggable
                                                onDragStart={() => setDragIndex(index)}
                                                onDragEnd={() => setDragIndex(null)}
                                                onDragOver={event => event.preventDefault()}
                                                onDrop={() => {
                                                    if (dragIndex != null) {
                                                        moveWord(dragIndex, index);
                                                    }
                                                    setDragIndex(null);
                                                }}
                                            >
                                                <span className="example-words__handle" title="Kéo để đổi thứ tự">
                                                    ⠿
                                                </span>
                                                <span className="example-words__order">{index + 1}.</span>
                                                <span className="example-words__label" title={word.label}>
                                                    {word.label}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-link text-danger p-0 ms-auto"
                                                    title="Bỏ khỏi ví dụ"
                                                    onClick={() => removeWord(index)}
                                                >
                                                    ✕
                                                </button>
                                            </li>
                                        ))}
                                    </ol>
                                )}

                                <div className="mt-2">
                                    <FilterSelect
                                        id="admin-example-word-add"
                                        options={lookups.entities ?? []}
                                        value={newWordEntity}
                                        disabled={wordsSaving}
                                        placeholder="Chọn thực thể để thêm"
                                        remotePath="entities"
                                        remoteKey="entities"
                                        onChange={setNewWordEntity}
                                    />
                                </div>

                                <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => void addWord()}
                                        disabled={!newWordEntity || wordsSaving}
                                    >
                                        + Thêm vào ví dụ
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => void saveWords()}
                                        disabled={wordsSaving}
                                    >
                                        {wordsSaving ? 'Đang lưu…' : 'Lưu thứ tự thực thể'}
                                    </button>
                                    {wordsStatus && (
                                        <span className={`small ${wordsFailed ? 'text-danger' : 'text-success'}`}>
                                            {wordsStatus}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
