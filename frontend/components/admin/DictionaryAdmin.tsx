'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import FilterSelect from '@/components/admin/FilterSelect';
import MarkPicker from '@/components/admin/MarkPicker';
import type { MarkRect } from '@/components/admin/MarkPicker';
import { ADMIN_RESOURCES, LOOKUP_PATHS, optionFromRow } from '@/lib/adminResources';
import type { AdminField, AdminLookups, AdminOption, AdminResource, AdminRow } from '@/lib/adminResources';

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
    // Bộ con của cấu tạo đang chọn (tab “Cấu tạo”)
    const [components, setComponents] = useState<AdminRow[]>([]);
    const [componentsLoading, setComponentsLoading] = useState(false);
    const [componentsStatus, setComponentsStatus] = useState('');
    const [componentsFailed, setComponentsFailed] = useState(false);
    const [newComponentId, setNewComponentId] = useState('');
    const [newComponentClassification, setNewComponentClassification] = useState('');
    const [componentDragIndex, setComponentDragIndex] = useState<number | null>(null);
    // Lọc diễn biến thực thể theo thực thể Từ / Đến
    const [evolutionFrom, setEvolutionFrom] = useState('');
    const [evolutionTo, setEvolutionTo] = useState('');
    // Lọc diễn biến âm đọc theo cách đọc gốc / đích
    const [pronunciationEvolutionFrom, setPronunciationEvolutionFrom] = useState('');
    const [pronunciationEvolutionTo, setPronunciationEvolutionTo] = useState('');
    // Các thực thể con của thực thể cha đang chọn (tab “Cấu tạo thực thể”)
    const [children, setChildren] = useState<ExampleWordItem[]>([]);
    const [childrenLoading, setChildrenLoading] = useState(false);
    const [childrenSaving, setChildrenSaving] = useState(false);
    const [childrenStatus, setChildrenStatus] = useState('');
    const [childrenFailed, setChildrenFailed] = useState(false);
    const [newChildEntity, setNewChildEntity] = useState('');
    const [childDragIndex, setChildDragIndex] = useState<number | null>(null);
    const [newParentEntity, setNewParentEntity] = useState('');
    // Các vùng đánh dấu trên ảnh dẫn chứng đang chọn (tab “Ảnh dẫn chứng”)
    const [marks, setMarks] = useState<AdminRow[]>([]);
    const [marksLoading, setMarksLoading] = useState(false);
    const [marksStatus, setMarksStatus] = useState('');
    const [marksFailed, setMarksFailed] = useState(false);
    const [markEntityId, setMarkEntityId] = useState('');
    // Vùng đang sửa (rỗng khi đang vẽ một vùng mới)
    const [markId, setMarkId] = useState('');
    const [markRect, setMarkRect] = useState({ x: '', y: '', width: '', height: '' });
    // Tải ảnh dẫn chứng lên kho R2 (tab “Ảnh dẫn chứng”)
    const [uploadSource, setUploadSource] = useState('');
    const [uploadPage, setUploadPage] = useState('');
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState('');
    const [uploadFailed, setUploadFailed] = useState(false);
    const [sourcePages, setSourcePages] = useState<AdminRow[]>([]);
    // Thay tệp ảnh cho bản ghi đang chọn
    const [replaceFile, setReplaceFile] = useState<File | null>(null);
    const [replacing, setReplacing] = useState(false);
    // Đổi khóa ô chọn tệp sau mỗi lần tải lên để có thể chọn lại đúng tệp đó
    const [fileInputKey, setFileInputKey] = useState(0);
    // Các ý nghĩa đã đi kèm cách đọc đang chọn (xếp lên đầu ô chọn Ý nghĩa ở tab Thực thể)
    const [pronunciationMeanings, setPronunciationMeanings] = useState<AdminOption[]>([]);
    // Các giải nghĩa của ý nghĩa đang chọn (tab “Nhóm giải nghĩa”)
    const [meaningExplanations, setMeaningExplanations] = useState<
        { explanationId: string; description: string }[]
    >([]);
    const [meaningExplanationsLoading, setMeaningExplanationsLoading] = useState(false);
    const [meaningExplanationsSaving, setMeaningExplanationsSaving] = useState(false);
    const [meaningExplanationsStatus, setMeaningExplanationsStatus] = useState('');
    const [meaningExplanationsFailed, setMeaningExplanationsFailed] = useState(false);
    const [newExplanationId, setNewExplanationId] = useState('');
    // Tạo / xoá ý nghĩa (tab “Ý nghĩa”)
    const [newMeaningOrigin, setNewMeaningOrigin] = useState('');
    const [creatingMeaning, setCreatingMeaning] = useState(false);
    const [deletingMeaning, setDeletingMeaning] = useState(false);
    const [meaningSaveStatus, setMeaningSaveStatus] = useState('');
    const [meaningSaveFailed, setMeaningSaveFailed] = useState(false);

    const resource = useMemo(
        () => ADMIN_RESOURCES.find(item => item.key === activeKey) ?? ADMIN_RESOURCES[0],
        [activeKey],
    );

    /**
     * Chưa chọn bản ghi nào thì biểu mẫu mặc định ở chế độ thêm mới: người dùng
     * nhập ngay mà không cần bấm “Thêm mới”.
     */
    const isCreating = creating || selected == null;

    // Chọn cách đọc ở tab Thực thể: nạp các ý nghĩa đã đi kèm cách đọc đó
    // (trong các thực thể đã lưu) để xếp chúng lên đầu ô chọn “Ý nghĩa”
    const selectedPronunciationId = typeof draft.pronunciationId === 'string' ? draft.pronunciationId : '';
    useEffect(() => {
        if (resource.key !== 'entities' || !selectedPronunciationId) {
            setPronunciationMeanings([]);
            return;
        }
        let cancelled = false;
        fetch(`/api/admin/pronunciations/${encodeURIComponent(selectedPronunciationId)}/meanings`)
            .then(response => (response.ok ? (response.json() as Promise<AdminRow[]>) : []))
            .then(rows => {
                if (cancelled) {
                    return;
                }
                setPronunciationMeanings(
                    (rows ?? [])
                        .map(row => optionFromRow('meanings', row))
                        .filter((option): option is AdminOption => option != null),
                );
            })
            .catch(() => {
                if (!cancelled) {
                    setPronunciationMeanings([]);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [resource.key, selectedPronunciationId]);

    /** Ô chọn Ý nghĩa ở tab Thực thể: ý nghĩa của cách đọc đang chọn lên trước. */
    const meaningOptions = useMemo(() => {
        const all = lookups.meanings ?? [];
        if (resource.key !== 'entities' || pronunciationMeanings.length === 0) {
            return all;
        }
        const prioritized = new Set(pronunciationMeanings.map(option => option.id));
        const ordered = [...pronunciationMeanings, ...all.filter(option => !prioritized.has(option.id))];
        // Lựa chọn chưa có mô tả (giải nghĩa) luôn đứng đầu danh sách
        return ordered.sort((left, right) => Number(right.empty === true) - Number(left.empty === true));
    }, [resource.key, pronunciationMeanings, lookups.meanings]);

    // Nạp dữ liệu cho các ô chọn một lần
    useEffect(() => {
        fetch('/api/admin/lookups')
            .then(response => (response.ok ? (response.json() as Promise<AdminLookups>) : {}))
            .then(setLookups)
            .catch(() => setLookups({}));
    }, []);

    const loadRows = useCallback(async (target: AdminResource, search: string, extra = '') => {
        setLoading(true);
        setError('');
        try {
            // Tab “Cấu tạo thực thể” liệt kê thực thể cha, không liệt kê từng quan hệ;
            // tab “Nhóm giải nghĩa” liệt kê các ý nghĩa để chọn ở bảng bên trái
            const url = target.key === 'entity-compositions'
                ? `/api/admin/entity-compositions/parents?q=${encodeURIComponent(search.trim())}`
                : target.key === 'meaning-explanations'
                    ? `/api/admin/meanings?q=${encodeURIComponent(search.trim())}&limit=50`
                    : `/api/admin/${target.key}?q=${encodeURIComponent(search.trim())}&limit=50${extra ? `&${extra}` : ''}`;
            const response = await fetch(url);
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

    /**
     * Tham số lọc thêm: tab “Diễn biến thực thể” lọc theo thực thể Từ / Đến;
     * tab “Diễn biến âm đọc” lọc theo cách đọc gốc / đích.
     */
    const extraQuery = useMemo(() => {
        const parts: string[] = [];
        if (resource.key === 'entity-evolutions') {
            if (evolutionFrom) {
                parts.push(`fromEntityId=${encodeURIComponent(evolutionFrom)}`);
            }
            if (evolutionTo) {
                parts.push(`toEntityId=${encodeURIComponent(evolutionTo)}`);
            }
        } else if (resource.key === 'pronunciation-evolutions') {
            if (pronunciationEvolutionFrom) {
                parts.push(`fromPronunciationId=${encodeURIComponent(pronunciationEvolutionFrom)}`);
            }
            if (pronunciationEvolutionTo) {
                parts.push(`toPronunciationId=${encodeURIComponent(pronunciationEvolutionTo)}`);
            }
        }
        return parts.join('&');
    }, [resource.key, evolutionFrom, evolutionTo, pronunciationEvolutionFrom, pronunciationEvolutionTo]);

    useEffect(() => {
        setSelected(null);
        setCreating(false);
        setDraft(toDraft(resource));
        setMessage('');
        const timer = window.setTimeout(() => {
            void loadRows(resource, query, extraQuery);
        }, SEARCH_DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [resource, query, extraQuery, loadRows]);

    const selectRow = (row: AdminRow) => {
        setSelected(row);
        setCreating(false);
        setDraft(toDraft(resource, row));
        setMessage('');
        // Tab cấu tạo thực thể: ô chọn thực thể cha luôn phản ánh dòng đang chọn
        if (resource.key === 'entity-compositions') {
            setNewParentEntity(row.parentEntityId == null ? '' : String(row.parentEntityId));
        }
        // Tab ý nghĩa: xoá biểu mẫu sửa giải nghĩa đang dở khi đổi ý nghĩa
        if (resource.key === 'meaning-explanations') {
            setNewExplanationId('');
            setMeaningSaveStatus('');
            setMeaningSaveFailed(false);
        }
    };

    // Khi chọn một nhóm giải nghĩa: nạp quan hệ gốc hiện tại của ý nghĩa đó
    useEffect(() => {
        setOriginId('');
        setOriginStatus('');
        setOriginFailed(false);
        if (resource.key !== 'meaning-explanations' || selected == null) {
            return;
        }
        const meaningId = selected.meaningId ?? selected.id;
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
        const meaningId = selected?.meaningId ?? selected?.id;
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

    /**
     * Chọn thực thể cha ở ô chọn của tab “Cấu tạo thực thể”: chọn xong là mở luôn
     * bảng cấu tạo (thêm/bỏ/đổi thứ tự thực thể con) của thực thể đó.
     */
    const startCompositionParent = async (entityId: string) => {
        setNewParentEntity(entityId);
        setMessage('');
        if (!entityId) {
            setSelected(null);
            return;
        }
        let label = `#${entityId}`;
        try {
            const response = await fetch(`/api/admin/entities?q=${encodeURIComponent(entityId)}&limit=1`);
            const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
            label = entityLabel(rows?.[0], entityId);
        } catch {
            // Giữ nhãn tạm nếu không đọc được thông tin thực thể
        }
        setCreating(false);
        setSelected({ parentEntityId: Number(entityId), parentEntityString: label });
    };

    /** Nạp danh sách cấu tạo con (đã sắp theo vị trí) của một cấu tạo gốc. */
    const loadComponents = useCallback(async (structureId: string) => {
        setComponentsLoading(true);
        try {
            const response = await fetch(`/api/admin/structures/${structureId}/components`);
            const data = response.ok ? ((await response.json()) as AdminRow[]) : [];
            setComponents((data ?? []).filter(row => row != null));
        } catch {
            setComponents([]);
        } finally {
            setComponentsLoading(false);
        }
    }, []);

    /** Quan hệ phân loại mặc định cho cấu tạo con mới (không được để trống). */
    const defaultClassification = useMemo(() => {
        const options = lookups.structureClassifications ?? [];
        return options.find(option => option.label === 'Không')?.id ?? options[0]?.id ?? '';
    }, [lookups.structureClassifications]);

    // Mỗi lần chọn một cấu tạo khác: nạp lại bảng cấu tạo con
    useEffect(() => {
        setComponents([]);
        setComponentsStatus('');
        setComponentsFailed(false);
        setNewComponentId('');
        setNewComponentClassification(defaultClassification);
        if (resource.key !== 'structures' || selected == null || selected.id == null) {
            return;
        }
        void loadComponents(String(selected.id));
    }, [resource.key, selected, loadComponents, defaultClassification]);

    /** Gắn một cấu tạo con vào cuối danh sách (chưa ghi xuống cơ sở dữ liệu). */
    const addComponent = async () => {
        if (!newComponentId) {
            return;
        }
        let glyph = '';
        try {
            const response = await fetch(`/api/admin/structures?q=${encodeURIComponent(newComponentId)}&limit=1`);
            const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
            const row = (rows ?? []).find(item => String(item.id) === newComponentId) ?? rows?.[0];
            glyph = row?.characterString == null ? '' : String(row.characterString);
        } catch {
            // Giữ nhãn tạm nếu không đọc được thông tin cấu tạo
        }
        const classificationId = newComponentClassification || defaultClassification;
        if (!classificationId) {
            setComponentsFailed(true);
            setComponentsStatus('Chọn quan hệ phân loại cho cấu tạo con.');
            return;
        }
        const classification = (lookups.structureClassifications ?? []).find(
            option => option.id === classificationId,
        );
        setComponents(previous => [
            ...previous,
            {
                structureComponentId: Number(newComponentId),
                structureComponentCharacterString: glyph,
                classificationId: Number(classificationId),
                classificationDescription: classification?.label ?? '',
                position: previous.length + 1,
            },
        ]);
        setNewComponentId('');
        setNewComponentClassification(defaultClassification);
        setComponentsFailed(false);
        setComponentsStatus('');
    };

    /** Bỏ một cấu tạo con khỏi danh sách (chưa ghi xuống cơ sở dữ liệu cho tới khi lưu). */
    const removeComponent = (index: number) => {
        setComponents(previous => previous.filter((_, current) => current !== index));
    };

    /** Đổi chỗ hai cấu tạo con trong danh sách (kéo thả). */
    const moveComponent = (from: number, to: number) => {
        if (from === to) {
            return;
        }
        setComponents(previous => {
            const next = [...previous];
            const [item] = next.splice(from, 1);
            next.splice(to, 0, item);
            return next;
        });
    };

    /** Ghi đè toàn bộ cấu tạo con của cấu tạo gốc theo đúng thứ tự trong danh sách. */
    const saveComponents = async () => {
        const structureId = selected?.id;
        if (structureId == null) {
            return;
        }
        setComponentsLoading(true);
        setComponentsStatus('');
        setComponentsFailed(false);
        try {
            const response = await fetch(`/api/admin/structures/${String(structureId)}/components`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    components: components.map(row => ({
                        structureComponentId: Number(row.structureComponentId),
                        classificationId: row.classificationId == null ? null : Number(row.classificationId),
                    })),
                }),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            await loadComponents(String(structureId));
            setComponentsStatus('Đã lưu cấu tạo con.');
        } catch (cause) {
            setComponentsFailed(true);
            setComponentsStatus(cause instanceof Error ? cause.message : 'Không lưu được cấu tạo con');
        } finally {
            setComponentsLoading(false);
        }
    };

    /** Nạp các vùng đánh dấu của một ảnh dẫn chứng. */
    const loadMarks = useCallback(async (imageId: string) => {
        setMarksLoading(true);
        try {
            const response = await fetch(`/api/admin/images/${imageId}/marks`);
            const data = response.ok ? ((await response.json()) as AdminRow[]) : [];
            setMarks((data ?? []).filter(row => row != null));
        } catch {
            setMarks([]);
        } finally {
            setMarksLoading(false);
        }
    }, []);

    // Mỗi lần chọn một ảnh khác: nạp lại danh sách vùng đánh dấu và xoá biểu mẫu
    useEffect(() => {
        setMarks([]);
        setMarksStatus('');
        setMarksFailed(false);
        setMarkEntityId('');
        setMarkId('');
        setMarkRect({ x: '', y: '', width: '', height: '' });
        if (resource.key !== 'images' || selected == null || selected.id == null) {
            return;
        }
        void loadMarks(String(selected.id));
    }, [resource.key, selected, loadMarks]);

    /** Vùng vừa kéo trên ảnh: điền toạ độ vào biểu mẫu. */
    const pickMarkRect = (rect: MarkRect) => {
        setMarkRect({
            x: String(rect.x),
            y: String(rect.y),
            width: String(rect.width),
            height: String(rect.height),
        });
        setMarksStatus('');
        setMarksFailed(false);
    };

    /** Đưa một vùng đã có lên biểu mẫu để sửa toạ độ. */
    const editMark = (row: AdminRow) => {
        setMarkId(row.id == null ? '' : String(row.id));
        setMarkEntityId(row.entityId == null ? '' : String(row.entityId));
        setMarkRect({
            x: row.x == null ? '' : String(row.x),
            y: row.y == null ? '' : String(row.y),
            width: row.width == null ? '' : String(row.width),
            height: row.height == null ? '' : String(row.height),
        });
        setMarksStatus('');
        setMarksFailed(false);
    };

    /**
     * Lưu vùng đánh dấu: đang sửa một vùng thì cập nhật, ngược lại thêm vùng mới.
     * Một chữ có thể có nhiều vùng trên cùng một ảnh nên không gộp theo thực thể.
     */
    const saveMark = async () => {
        const imageId = selected?.id;
        if (imageId == null || !markEntityId) {
            return;
        }
        const number = (value: string) => (value.trim() === '' ? null : Number(value));
        const editing = markId !== '';
        const url = editing ? `/api/admin/marks/${markId}` : '/api/admin/marks';
        setMarksStatus('');
        setMarksFailed(false);
        try {
            const response = await fetch(url, {
                method: editing ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageId: Number(imageId),
                    entityId: Number(markEntityId),
                    x: number(markRect.x),
                    y: number(markRect.y),
                    width: number(markRect.width),
                    height: number(markRect.height),
                }),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            const saved = (await response.json().catch(() => ({}))) as AdminRow;
            await loadMarks(String(imageId));
            if (editing) {
                setMarkId(saved.id == null ? markId : String(saved.id));
            } else {
                // Vùng mới đã lưu: xoá toạ độ để khoanh tiếp vị trí khác của cùng chữ
                setMarkId('');
                setMarkRect({ x: '', y: '', width: '', height: '' });
            }
            setMarksStatus(editing ? 'Đã cập nhật vùng đánh dấu.' : 'Đã thêm vùng đánh dấu.');
        } catch (cause) {
            setMarksFailed(true);
            setMarksStatus(cause instanceof Error ? cause.message : 'Không lưu được vùng đánh dấu');
        }
    };

    /** Bỏ một vùng đánh dấu khỏi ảnh. */
    const removeMark = async (row: AdminRow) => {
        const imageId = selected?.id;
        if (imageId == null || row.id == null) {
            return;
        }
        setMarksStatus('');
        setMarksFailed(false);
        try {
            const response = await fetch(`/api/admin/marks/${String(row.id)}`, { method: 'DELETE' });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            if (markId === String(row.id)) {
                setMarkId('');
                setMarkEntityId('');
                setMarkRect({ x: '', y: '', width: '', height: '' });
            }
            await loadMarks(String(imageId));
            setMarksStatus('Đã xoá vùng đánh dấu.');
        } catch (cause) {
            setMarksFailed(true);
            setMarksStatus(cause instanceof Error ? cause.message : 'Không xoá được vùng đánh dấu');
        }
    };

    /** Các trang đã có ảnh của nguồn đang chọn (để chọn trang cần cập nhật). */
    useEffect(() => {
        if (resource.key !== 'images' || !uploadSource) {
            setSourcePages([]);
            return;
        }
        let cancelled = false;
        fetch(`/api/admin/images?sourceId=${encodeURIComponent(uploadSource)}&limit=50`)
            .then(response => (response.ok ? (response.json() as Promise<AdminRow[]>) : []))
            .then(rows => {
                if (!cancelled) {
                    setSourcePages((rows ?? []).filter(row => row != null));
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setSourcePages([]);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [resource.key, uploadSource]);

    /** Ảnh đã có của (nguồn, trang) đang nhập — tải lên sẽ thay ảnh cũ. */
    const existingPage = useMemo(
        () => sourcePages.find(row => String(row.page ?? '') === uploadPage.trim()),
        [sourcePages, uploadPage],
    );

    /**
     * Tải ảnh của một trang lên kho gốc: chọn nguồn, nhập số trang rồi chọn tệp.
     * Trang đã có ảnh trong nguồn đó thì ảnh cũ được thay thế.
     */
    const uploadImageFile = async () => {
        if (!uploadSource) {
            setUploadFailed(true);
            setUploadStatus('Chọn nguồn của ảnh.');
            return;
        }
        if (!uploadPage.trim() || Number(uploadPage) <= 0) {
            setUploadFailed(true);
            setUploadStatus('Nhập số trang (số nguyên dương).');
            return;
        }
        if (!uploadFile) {
            setUploadFailed(true);
            setUploadStatus('Chọn tệp ảnh cần tải lên.');
            return;
        }
        setUploading(true);
        setUploadStatus('');
        setUploadFailed(false);
        try {
            const form = new FormData();
            form.append('sourceId', uploadSource);
            form.append('page', uploadPage.trim());
            form.append('file', uploadFile);
            const response = await fetch('/api/admin/media/images', { method: 'POST', body: form });
            const payload = (await response.json().catch(() => ({}))) as AdminRow & {
                error?: string;
                message?: string;
            };
            if (!response.ok) {
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            await loadRows(resource, query);
            setUploadFile(null);
            setFileInputKey(previous => previous + 1);
            setSelected(payload);
            setDraft(toDraft(resource, payload));
            setUploadStatus(
                existingPage
                    ? `Đã thay ảnh của trang ${uploadPage.trim()}.`
                    : `Đã tải ảnh cho trang ${uploadPage.trim()}.`,
            );
            // Nạp lại danh sách trang của nguồn để gợi ý đúng
            setSourcePages(previous => {
                const others = previous.filter(row => String(row.page ?? '') !== uploadPage.trim());
                return [...others, payload].sort((left, right) => Number(left.page ?? 0) - Number(right.page ?? 0));
            });
        } catch (cause) {
            setUploadFailed(true);
            setUploadStatus(cause instanceof Error ? cause.message : 'Không tải được ảnh');
        } finally {
            setUploading(false);
        }
    };

    /** Thay tệp ảnh cho bản ghi ảnh đang chọn (giữ nguyên nguồn và trang). */
    const replaceSelectedImageFile = async () => {
        const imageId = selected?.id;
        if (imageId == null || !replaceFile) {
            return;
        }
        setReplacing(true);
        setUploadFailed(false);
        setUploadStatus('');
        try {
            const form = new FormData();
            form.append('file', replaceFile);
            const response = await fetch(`/api/admin/media/images/${String(imageId)}/file`, {
                method: 'PUT',
                body: form,
            });
            const payload = (await response.json().catch(() => ({}))) as AdminRow & {
                error?: string;
                message?: string;
            };
            if (!response.ok) {
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            setReplaceFile(null);
            setFileInputKey(previous => previous + 1);
            setSelected(payload);
            setDraft(toDraft(resource, payload));
            await loadMarks(String(imageId));
            setUploadStatus('Đã thay tệp ảnh và cắt lại các vùng đánh dấu.');
        } catch (cause) {
            setUploadFailed(true);
            setUploadStatus(cause instanceof Error ? cause.message : 'Không thay được tệp ảnh');
        } finally {
            setReplacing(false);
        }
    };

    /** Cắt lại ảnh nhỏ của mọi vùng đánh dấu trên ảnh đang chọn. */
    const recropImageMarks = async () => {
        const imageId = selected?.id;
        if (imageId == null) {
            return;
        }
        setMarksStatus('');
        setMarksFailed(false);
        try {
            const response = await fetch(`/api/admin/media/images/${String(imageId)}/crop`, { method: 'POST' });
            const payload = (await response.json().catch(() => ({}))) as { cropped?: number; error?: string; message?: string };
            if (!response.ok) {
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            await loadMarks(String(imageId));
            setMarksStatus(`Đã cắt lại ${payload.cropped ?? 0} vùng đánh dấu.`);
        } catch (cause) {
            setMarksFailed(true);
            setMarksStatus(cause instanceof Error ? cause.message : 'Không cắt lại được ảnh');
        }
    };

    /** Nạp danh sách thực thể con (đã sắp theo vị trí) của một thực thể cha. */
    const loadChildren = useCallback(async (parentEntityId: string) => {        setChildrenLoading(true);        try {
            const response = await fetch(
                `/api/admin/entity-compositions?parentEntityId=${encodeURIComponent(parentEntityId)}`,
            );
            const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
            setChildren(
                (rows ?? [])
                    .filter(row => row != null && row.childEntityId != null)
                    .sort((left, right) => Number(left.position ?? 0) - Number(right.position ?? 0))
                    .map(row => ({
                        entityId: String(row.childEntityId),
                        label: entityLabel(row.childEntity, String(row.childEntityId)),
                    })),
            );
        } catch {
            setChildren([]);
        } finally {
            setChildrenLoading(false);
        }
    }, []);

    // Mỗi lần chọn một thực thể cha khác: nạp lại danh sách thực thể con
    useEffect(() => {
        setChildren([]);
        setChildrenStatus('');
        setChildrenFailed(false);
        setNewChildEntity('');
        if (resource.key !== 'entity-compositions' || selected == null || selected.parentEntityId == null) {
            return;
        }
        void loadChildren(String(selected.parentEntityId));
    }, [resource.key, selected, loadChildren]);

    /** Thêm một thực thể con vào cuối danh sách (chưa ghi xuống cơ sở dữ liệu). */
    const addChild = async () => {
        if (!newChildEntity) {
            return;
        }
        let label = `#${newChildEntity}`;
        try {
            const response = await fetch(`/api/admin/entities?q=${encodeURIComponent(newChildEntity)}&limit=1`);
            const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
            label = entityLabel(rows?.[0], newChildEntity);
        } catch {
            // Giữ nhãn tạm nếu không đọc được thông tin thực thể
        }
        setChildren(previous => [...previous, { entityId: newChildEntity, label }]);
        setNewChildEntity('');
        setChildrenFailed(false);
        setChildrenStatus('');
    };

    /** Bỏ một thực thể con khỏi danh sách (chưa ghi xuống cơ sở dữ liệu cho tới khi lưu). */
    const removeChild = (index: number) => {
        setChildren(previous => previous.filter((_, current) => current !== index));
    };

    /** Đổi chỗ hai thực thể con trong danh sách (kéo thả). */
    const moveChild = (from: number, to: number) => {
        if (from === to) {
            return;
        }
        setChildren(previous => {
            const next = [...previous];
            const [item] = next.splice(from, 1);
            next.splice(to, 0, item);
            return next;
        });
    };

    /** Ghi đè toàn bộ thực thể con của thực thể cha theo đúng thứ tự trong danh sách. */
    const saveChildren = async () => {
        const parentEntityId = selected?.parentEntityId;
        if (parentEntityId == null) {
            return;
        }
        setChildrenSaving(true);
        setChildrenStatus('');
        setChildrenFailed(false);
        try {
            const response = await fetch(
                `/api/admin/entity-compositions/parents/${String(parentEntityId)}/children`,
                {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ childEntityIds: children.map(child => Number(child.entityId)) }),
                },
            );
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            await loadChildren(String(parentEntityId));
            setChildrenStatus('Đã lưu cấu tạo thực thể.');
            // Cập nhật lại danh sách thực thể cha bên trái (thực thể mới có thể chưa có trong bảng)
            await loadRows(resource, query, extraQuery);
        } catch (cause) {
            setChildrenFailed(true);
            setChildrenStatus(cause instanceof Error ? cause.message : 'Không lưu được cấu tạo thực thể');
        } finally {
            setChildrenSaving(false);
        }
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

    /** Nạp các giải nghĩa hiện có của một ý nghĩa (tab “Nhóm giải nghĩa”). */
    const loadMeaningExplanations = useCallback(async (meaningId: string) => {
        setMeaningExplanationsLoading(true);
        try {
            const response = await fetch(`/api/admin/meanings?q=${encodeURIComponent(meaningId)}&limit=1`);
            const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
            const row = (rows ?? []).find(item => String(item.id) === meaningId) ?? rows?.[0];
            const list = Array.isArray(row?.explanations) ? (row?.explanations as AdminRow[]) : [];
            setMeaningExplanations(
                list
                    .filter(item => item != null && item.id != null)
                    .map(item => ({
                        explanationId: String(item.id),
                        description: item.description == null ? '' : String(item.description),
                    })),
            );
        } catch {
            setMeaningExplanations([]);
        } finally {
            setMeaningExplanationsLoading(false);
        }
    }, []);

    // Mỗi lần chọn một ý nghĩa khác: nạp lại nhóm giải nghĩa của ý nghĩa đó
    useEffect(() => {
        setMeaningExplanations([]);
        setMeaningExplanationsStatus('');
        setMeaningExplanationsFailed(false);
        setNewExplanationId('');
        if (resource.key !== 'meaning-explanations' || selected == null || selected.id == null) {
            return;
        }
        void loadMeaningExplanations(String(selected.id));
    }, [resource.key, selected, loadMeaningExplanations]);

    /** Thêm một giải nghĩa đã có vào nhóm (chưa ghi xuống cơ sở dữ liệu). */
    const addMeaningExplanation = async () => {
        if (!newExplanationId) {
            return;
        }
        if (meaningExplanations.some(item => item.explanationId === newExplanationId)) {
            setMeaningExplanationsFailed(true);
            setMeaningExplanationsStatus('Giải nghĩa này đã có trong nhóm.');
            return;
        }
        let description = '';
        try {
            const response = await fetch(`/api/admin/explanations?q=${encodeURIComponent(newExplanationId)}&limit=1`);
            const rows = response.ok ? ((await response.json()) as AdminRow[]) : [];
            const row = (rows ?? []).find(item => String(item.id) === newExplanationId) ?? rows?.[0];
            description = row?.description == null ? '' : String(row.description);
        } catch {
            // Giữ mô tả trống nếu không đọc được thông tin giải nghĩa
        }
        setMeaningExplanations(previous => [...previous, { explanationId: newExplanationId, description }]);
        setNewExplanationId('');
        setMeaningExplanationsFailed(false);
        setMeaningExplanationsStatus('');
    };

    /** Bỏ một giải nghĩa khỏi nhóm (chưa ghi xuống cơ sở dữ liệu cho tới khi lưu). */
    const removeMeaningExplanation = (index: number) => {
        setMeaningExplanations(previous => previous.filter((_, current) => current !== index));
        setMeaningExplanationsFailed(false);
        setMeaningExplanationsStatus('');
    };

    /** Ghi đè toàn bộ giải nghĩa của ý nghĩa theo đúng danh sách hiện tại. */
    const saveMeaningExplanations = async () => {
        const meaningId = selected?.id;
        if (meaningId == null) {
            return;
        }
        setMeaningExplanationsSaving(true);
        setMeaningExplanationsStatus('');
        setMeaningExplanationsFailed(false);
        try {
            const response = await fetch(
                `/api/admin/meaning-explanations/meanings/${String(meaningId)}/explanations`,
                {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        explanationIds: meaningExplanations.map(item => Number(item.explanationId)),
                    }),
                },
            );
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            await loadMeaningExplanations(String(meaningId));
            setMeaningExplanationsStatus('Đã lưu nhóm giải nghĩa.');
            await loadRows(resource, query);
        } catch (cause) {
            setMeaningExplanationsFailed(true);
            setMeaningExplanationsStatus(cause instanceof Error ? cause.message : 'Không lưu được nhóm giải nghĩa');
        } finally {
            setMeaningExplanationsSaving(false);
        }
    };

    /** Tạo một ý nghĩa mới (mã tự động) — tab “Ý nghĩa”. */
    const createMeaning = async () => {
        setCreatingMeaning(true);
        setMeaningSaveStatus('');
        setMeaningSaveFailed(false);
        try {
            const response = await fetch('/api/admin/meanings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ originId: newMeaningOrigin === '' ? null : Number(newMeaningOrigin) }),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            const saved = (await response.json().catch(() => null)) as AdminRow | null;
            setNewMeaningOrigin('');
            setMeaningSaveStatus(
                saved?.id == null ? 'Đã tạo ý nghĩa mới.' : `Đã tạo ý nghĩa #${String(saved.id)}.`,
            );
            await loadRows(resource, query);
            if (saved != null && typeof saved === 'object' && saved.id != null) {
                setSelected(saved);
                setDraft(toDraft(resource, saved));
            }
        } catch (cause) {
            setMeaningSaveFailed(true);
            setMeaningSaveStatus(cause instanceof Error ? cause.message : 'Không tạo được ý nghĩa');
        } finally {
            setCreatingMeaning(false);
        }
    };

    /** Xoá ý nghĩa đang chọn — tab “Ý nghĩa”. */
    const deleteMeaning = async () => {
        const meaningId = selected?.id;
        if (meaningId == null) {
            return;
        }
        if (!window.confirm(`Xoá ý nghĩa #${String(meaningId)}?`)) {
            return;
        }
        setDeletingMeaning(true);
        setMeaningSaveStatus('');
        setMeaningSaveFailed(false);
        try {
            const response = await fetch(`/api/admin/meanings/${encodeURIComponent(String(meaningId))}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error(`Backend trả về ${response.status}`);
            }
            setSelected(null);
            setDraft(toDraft(resource));
            setMeaningSaveStatus('Đã xoá ý nghĩa.');
            await loadRows(resource, query);
        } catch (cause) {
            setMeaningSaveFailed(true);
            setMeaningSaveStatus(cause instanceof Error ? cause.message : 'Không xoá được ý nghĩa');
        } finally {
            setDeletingMeaning(false);
        }
    };

    const save = async () => {
        setSaving(true);
        setMessage('');
        setError('');
        try {
            const segments = isCreating ? null : idPath(resource, selected);
            const url = isCreating || segments == null
                ? `/api/admin/${resource.key}`
                : `/api/admin/${resource.key}/${segments.map(encodeURIComponent).join('/')}`;
            const response = await fetch(url, {
                method: isCreating || segments == null ? 'POST' : 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(toPayload(resource, draft, isCreating)),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
                throw new Error(payload.error || payload.message || `Backend trả về ${response.status}`);
            }
            setMessage(isCreating ? 'Đã thêm bản ghi mới.' : 'Đã lưu thay đổi.');
            setCreating(false);
            // Bản ghi vừa thêm được chọn luôn để tránh bấm Lưu lần nữa lại tạo bản trùng
            const saved = (await response.json().catch(() => null)) as AdminRow | null;
            if (saved != null && typeof saved === 'object' && !Array.isArray(saved) && Object.keys(saved).length > 0) {
                setSelected(saved);
                setDraft(toDraft(resource, saved));
            }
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
        const disabled = saving || (field.idField && !isCreating && !field.alwaysEditable);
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
            const options = resource.key === 'entities' && field.key === 'meaningId'
                ? meaningOptions
                : (field.optionsKey ? lookups[field.optionsKey] : undefined) ?? [];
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

    const editable = resource.key !== 'entity-compositions' && resource.key !== 'meaning-explanations';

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
                                setEvolutionFrom('');
                                setEvolutionTo('');
                                setPronunciationEvolutionFrom('');
                                setPronunciationEvolutionTo('');
                                setNewParentEntity('');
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
                <div className="col-12 col-lg-3">
                    {resource.key === 'entity-evolutions' && (
                        <div className="border rounded p-2 mb-2 bg-light">
                            <div className="row g-2">
                                <div className="col-12 col-md-6">
                                    <label className="form-label small mb-1" htmlFor="admin-evolution-from">
                                        Thực thể Từ
                                    </label>
                                    <FilterSelect
                                        id="admin-evolution-from"
                                        options={lookups.entitiesWithMeaning ?? lookups.entities ?? []}
                                        value={evolutionFrom}
                                        placeholder="Mọi thực thể"
                                        remotePath="entities"
                                        remoteKey="entitiesWithMeaning"
                                        onChange={setEvolutionFrom}
                                    />
                                </div>
                                <div className="col-12 col-md-6">
                                    <label className="form-label small mb-1" htmlFor="admin-evolution-to">
                                        Thực thể Đến
                                    </label>
                                    <FilterSelect
                                        id="admin-evolution-to"
                                        options={lookups.entitiesWithMeaning ?? lookups.entities ?? []}
                                        value={evolutionTo}
                                        placeholder="Mọi thực thể"
                                        remotePath="entities"
                                        remoteKey="entitiesWithMeaning"
                                        onChange={setEvolutionTo}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {resource.key === 'pronunciation-evolutions' && (
                        <div className="border rounded p-2 mb-2 bg-light">
                            <div className="row g-2">
                                <div className="col-12 col-md-6">
                                    <label
                                        className="form-label small mb-1"
                                        htmlFor="admin-pronunciation-evolution-from"
                                    >
                                        Cách đọc gốc
                                    </label>
                                    <FilterSelect
                                        id="admin-pronunciation-evolution-from"
                                        options={lookups.pronunciations ?? []}
                                        value={pronunciationEvolutionFrom}
                                        placeholder="Mọi cách đọc"
                                        remotePath="pronunciations"
                                        remoteKey="pronunciations"
                                        onChange={setPronunciationEvolutionFrom}
                                    />
                                </div>
                                <div className="col-12 col-md-6">
                                    <label
                                        className="form-label small mb-1"
                                        htmlFor="admin-pronunciation-evolution-to"
                                    >
                                        Cách đọc đích
                                    </label>
                                    <FilterSelect
                                        id="admin-pronunciation-evolution-to"
                                        options={lookups.pronunciations ?? []}
                                        value={pronunciationEvolutionTo}
                                        placeholder="Mọi cách đọc"
                                        remotePath="pronunciations"
                                        remoteKey="pronunciations"
                                        onChange={setPronunciationEvolutionTo}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="d-flex flex-wrap align-items-end gap-2 mb-2">
                        {resource.key === 'structures' ? (
                            // Tab cấu tạo: ô tìm kiếm có danh sách xổ xuống để chọn nhanh một cấu tạo
                            <div className="flex-grow-1" style={{ minWidth: '16rem' }}>
                                <label className="form-label small mb-1" htmlFor="admin-structure-pick">
                                    Tìm trong “{resource.label}”
                                </label>
                                <FilterSelect
                                    id="admin-structure-pick"
                                    options={lookups.structures ?? []}
                                    value={query}
                                    placeholder={resource.searchPlaceholder ?? 'Nhập để tìm…'}
                                    remotePath="structures"
                                    remoteKey="structures"
                                    onChange={setQuery}
                                />
                            </div>
                        ) : resource.key === 'entity-compositions' ? (
                            // Tab cấu tạo thực thể: ô chọn thực thể cha, chọn xong là mở luôn bảng cấu tạo
                            <div className="flex-grow-1" style={{ minWidth: '16rem' }}>
                                <label className="form-label small mb-1" htmlFor="admin-composition-parent-add">
                                    Thực thể cha
                                </label>
                                <FilterSelect
                                    id="admin-composition-parent-add"
                                    options={lookups.entities ?? []}
                                    value={newParentEntity}
                                    placeholder="Chọn hoặc gõ để tìm thực thể cha"
                                    remotePath="entities"
                                    remoteKey="entities"
                                    onChange={value => void startCompositionParent(value)}
                                />
                            </div>
                        ) : resource.key === 'examples' ? (
                            // Tab ví dụ: ô tìm kiếm có danh sách xổ xuống để chọn nhanh một ví dụ;
                            // gõ một phần xâu Hán Nôm / Quốc ngữ (ở bất kỳ vị trí nào) để lọc
                            <div className="flex-grow-1" style={{ minWidth: '16rem' }}>
                                <label className="form-label small mb-1" htmlFor="admin-example-pick">
                                    Tìm trong “{resource.label}”
                                </label>
                                <FilterSelect
                                    id="admin-example-pick"
                                    options={lookups.examples ?? []}
                                    value={query}
                                    placeholder={resource.searchPlaceholder ?? 'Nhập để tìm…'}
                                    remotePath="examples"
                                    remoteKey="examples"
                                    onChange={setQuery}
                                />
                            </div>
                        ) : resource.key !== 'entity-evolutions' && resource.key !== 'pronunciation-evolutions' ? (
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
                        ) : null}
                        {resource.key !== 'entity-compositions' && (
                            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={startCreate}>
                                + Thêm mới
                            </button>
                        )}
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => void loadRows(resource, query, extraQuery)}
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

                <div className="col-12 col-lg-9">
                    <div className="border rounded p-3 h-100">
                        <h2 className="h6 mb-1">
                            {resource.key === 'entity-compositions'
                                ? selected
                                    ? `Cấu tạo của ${formatCell(selected.parentEntityString)}`
                                    : 'Chọn một thực thể cha'
                                : resource.key === 'meaning-explanations'
                                    ? selected
                                        ? `Ý nghĩa #${formatCell(selected.id)}`
                                        : 'Thêm ý nghĩa'
                                    : isCreating
                                        ? `Thêm ${resource.label.toLowerCase()}`
                                        : `Sửa ${resource.label.toLowerCase()}`}
                        </h2>
                        <p className="small text-secondary mb-3">
                            {resource.key === 'entity-compositions'
                                ? 'Chọn thực thể con để thêm, kéo thả để đổi thứ tự, bấm ✕ để bỏ; sau đó bấm Lưu.'
                                : resource.key === 'meaning-explanations'
                                    ? selected
                                        ? 'Thêm, sửa hay bỏ các giải nghĩa của ý nghĩa này rồi bấm Lưu nhóm giải nghĩa; có thể đổi nhóm giải nghĩa nguồn gốc ở dưới.'
                                        : 'Chọn một ý nghĩa ở bảng bên trái để sửa, hoặc tạo ý nghĩa mới ở dưới.'
                                    : isCreating
                                        ? 'Điền các trường rồi bấm Lưu để thêm bản ghi mới; hoặc bấm một dòng trong bảng để sửa.'
                                        : 'Sửa các trường rồi bấm Lưu. Bấm Xoá để bỏ bản ghi khỏi từ điển.'}
                        </p>

                        {resource.key === 'images' && (
                            <div className="border rounded p-3 mb-3 bg-body-tertiary">
                                <h3 className="h6 mb-1">Tải ảnh trang tư liệu lên</h3>
                                <p className="small text-secondary mb-2">
                                    Chọn nguồn, nhập số trang rồi chọn tệp ảnh. Nếu nguồn đã có ảnh ở trang đó
                                    thì ảnh cũ được thay thế.
                                </p>
                                <div className="row g-2">
                                    <div className="col-12 col-md-5">
                                        <label className="form-label small mb-1" htmlFor="admin-upload-source">
                                            Nguồn
                                        </label>
                                        <FilterSelect
                                            id="admin-upload-source"
                                            options={lookups.sources ?? []}
                                            value={uploadSource}
                                            placeholder="Chọn nguồn của ảnh"
                                            remotePath="sources"
                                            remoteKey="sources"
                                            allowEmpty={false}
                                            onChange={setUploadSource}
                                        />
                                    </div>
                                    <div className="col-6 col-md-3">
                                        <label className="form-label small mb-1" htmlFor="admin-upload-page">
                                            Thứ tự trang
                                        </label>
                                        <input
                                            id="admin-upload-page"
                                            className="form-control form-control-sm"
                                            type="number"
                                            min={1}
                                            list="admin-upload-pages"
                                            value={uploadPage}
                                            onChange={event => setUploadPage(event.target.value)}
                                        />
                                        <datalist id="admin-upload-pages">
                                            {sourcePages.map(row => (
                                                <option key={String(row.id)} value={String(row.page ?? '')}>
                                                    {`ảnh #${String(row.id)}`}
                                                </option>
                                            ))}
                                        </datalist>
                                    </div>
                                    <div className="col-12 col-md-4">
                                        <label className="form-label small mb-1" htmlFor="admin-upload-file">
                                            Tệp ảnh
                                        </label>
                                        <input
                                            id="admin-upload-file"
                                            key={`upload-${fileInputKey}`}
                                            className="form-control form-control-sm"
                                            type="file"
                                            accept="image/*"
                                            onChange={event => setUploadFile(event.target.files?.[0] ?? null)}
                                        />
                                    </div>
                                </div>
                                {sourcePages.length > 0 && (
                                    <p className="small text-secondary mb-0 mt-1">
                                        Trang đã có ảnh trong nguồn:{' '}
                                        {sourcePages.map(row => String(row.page ?? '?')).join(', ')}. Chọn một
                                        trang trong danh sách gợi ý để cập nhật ảnh của trang đó.
                                    </p>
                                )}
                                {existingPage && (
                                    <p className="small text-danger mb-0 mt-1">
                                        Trang {uploadPage.trim()} đã có ảnh #{String(existingPage.id)} — tải lên
                                        sẽ thay ảnh cũ.
                                    </p>
                                )}
                                <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => void uploadImageFile()}
                                        disabled={uploading}
                                    >
                                        {uploading ? 'Đang tải…' : existingPage ? 'Thay ảnh trang này' : 'Tải ảnh lên'}
                                    </button>
                                    {selected?.id != null && (
                                        <>
                                            <span className="vr d-none d-md-inline" />
                                            <input
                                                className="form-control form-control-sm"
                                                style={{ maxWidth: '17rem' }}
                                                type="file"
                                                accept="image/*"
                                                key={`replace-${fileInputKey}`}
                                                aria-label="Tệp ảnh thay thế"
                                                onChange={event =>
                                                    setReplaceFile(event.target.files?.[0] ?? null)
                                                }
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-secondary"
                                                onClick={() => void replaceSelectedImageFile()}
                                                disabled={replacing || !replaceFile}
                                            >
                                                {replacing ? 'Đang thay…' : 'Thay tệp cho ảnh đang chọn'}
                                            </button>
                                        </>
                                    )}
                                    {uploadStatus && (
                                        <span className={`small ${uploadFailed ? 'text-danger' : 'text-success'}`}>
                                            {uploadStatus}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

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
                                    {!isCreating && selected != null && (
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
                                        {isCreating ? 'Làm mới biểu mẫu' : 'Bỏ chọn'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {resource.key === 'meaning-explanations' && selected == null && (
                            <div className="border rounded p-3">
                                <h3 className="h6 mb-1">Tạo ý nghĩa mới</h3>
                                <p className="small text-secondary mb-2">
                                    Mã ý nghĩa được cấp tự động. Có thể chọn sẵn nhóm giải nghĩa nguồn gốc.
                                </p>
                                <label className="form-label small mb-1" htmlFor="admin-meaning-new-origin">
                                    Ý nghĩa nguồn gốc
                                </label>
                                <FilterSelect
                                    id="admin-meaning-new-origin"
                                    options={lookups.meanings ?? []}
                                    value={newMeaningOrigin}
                                    disabled={creatingMeaning}
                                    placeholder="Không có"
                                    remotePath="meanings"
                                    remoteKey="meanings"
                                    onChange={setNewMeaningOrigin}
                                />
                                <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => void createMeaning()}
                                        disabled={creatingMeaning}
                                    >
                                        {creatingMeaning ? 'Đang tạo…' : 'Tạo ý nghĩa'}
                                    </button>
                                    {meaningSaveStatus && (
                                        <span
                                            className={`small ${
                                                meaningSaveFailed ? 'text-danger' : 'text-success'
                                            }`}
                                        >
                                            {meaningSaveStatus}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        {resource.key === 'meaning-explanations' && selected != null && (
                            <div className="mt-3">
                                <h3 className="h6 mb-1">Các giải nghĩa của nhóm</h3>
                                <p className="small text-secondary mb-2">
                                    Ý nghĩa #{(selected.meaningId ?? selected.id) == null ? '?' : formatCell(selected.meaningId ?? selected.id)}:
                                    thêm giải nghĩa đã có, bấm ✕ để bỏ khỏi nhóm, sau đó bấm Lưu nhóm
                                    giải nghĩa.
                                </p>
                                <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-danger"
                                        onClick={() => void deleteMeaning()}
                                        disabled={deletingMeaning || meaningExplanationsSaving}
                                    >
                                        {deletingMeaning ? 'Đang xoá…' : 'Xoá ý nghĩa'}
                                    </button>
                                    {meaningSaveStatus && (
                                        <span
                                            className={`small ${
                                                meaningSaveFailed ? 'text-danger' : 'text-success'
                                            }`}
                                        >
                                            {meaningSaveStatus}
                                        </span>
                                    )}
                                </div>

                                {meaningExplanationsLoading ? (
                                    <span className="small text-secondary">Đang tải…</span>
                                ) : meaningExplanations.length === 0 ? (
                                    <p className="small text-secondary mb-2">Nhóm này chưa có giải nghĩa nào.</p>
                                ) : (
                                    <ol className="example-words">
                                        {meaningExplanations.map((item, index) => (
                                            <li key={`${item.explanationId}-${index}`} className="example-words__item">
                                                <span className="example-words__order">{index + 1}.</span>
                                                <span className="example-words__label" title={item.description}>
                                                    <span className="text-secondary me-1">
                                                        #{item.explanationId}
                                                    </span>
                                                    {item.description || '—'}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-link text-danger p-0 ms-auto"
                                                    title="Bỏ khỏi nhóm giải nghĩa"
                                                    onClick={() => removeMeaningExplanation(index)}
                                                >
                                                    ✕
                                                </button>
                                            </li>
                                        ))}
                                    </ol>
                                )}

                                <div className="mt-2">
                                    <FilterSelect
                                        id="admin-meaning-explanation-add"
                                        options={lookups.explanations ?? []}
                                        value={newExplanationId}
                                        disabled={meaningExplanationsSaving}
                                        placeholder="Chọn giải nghĩa để thêm"
                                        remotePath="explanations"
                                        remoteKey="explanations"
                                        onChange={setNewExplanationId}
                                    />
                                </div>

                                <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => void addMeaningExplanation()}
                                        disabled={!newExplanationId || meaningExplanationsSaving}
                                    >
                                        + Thêm giải nghĩa
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => void saveMeaningExplanations()}
                                        disabled={meaningExplanationsSaving}
                                    >
                                        {meaningExplanationsSaving ? 'Đang lưu…' : 'Lưu nhóm giải nghĩa'}
                                    </button>
                                    {meaningExplanationsStatus && (
                                        <span
                                            className={`small ${
                                                meaningExplanationsFailed ? 'text-danger' : 'text-success'
                                            }`}
                                        >
                                            {meaningExplanationsStatus}
                                        </span>
                                    )}
                                </div>

                            </div>
                        )}

                        {resource.key === 'meaning-explanations' && selected != null && (
                            <div className="border-top mt-3 pt-3">
                                <h3 className="h6 mb-1">Quan hệ gốc</h3>
                                <p className="small text-secondary mb-2">
                                    Chọn một nhóm giải nghĩa khác làm nguồn gốc cho nhóm này
                                    {(selected.meaningId ?? selected.id) != null
                                        ? ` (#${selected.meaningId ?? selected.id})`
                                        : ''}
                                    .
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
                                        options={lookups.entitiesWithMeaning ?? lookups.entities ?? []}
                                        value={newWordEntity}
                                        disabled={wordsSaving}
                                        placeholder="Chọn thực thể để thêm"
                                        remotePath="entities"
                                        remoteKey="entitiesWithMeaning"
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

                        {resource.key === 'images' && selected != null && (
                            <div className="border-top mt-3 pt-3">
                                <h3 className="h6 mb-1">Vùng đánh dấu trên ảnh</h3>
                                <p className="small text-secondary mb-2">
                                    Kéo chuột trên ảnh để khoanh vùng chữ, chọn thực thể rồi bấm Lưu đánh dấu. Một chữ
                                    có thể được khoanh ở nhiều vị trí trên cùng một trang: mỗi lần Lưu là một vùng
                                    mới; bấm “Sửa” ở một dòng để nạp lại toạ độ của vùng đó.
                                </p>

                                <MarkPicker
                                    link={selected.link == null || selected.link === '' ? undefined : String(selected.link)}
                                    rects={marks.map(row => ({
                                        rect: {
                                            x: Number(row.x ?? 0),
                                            y: Number(row.y ?? 0),
                                            width: Number(row.width ?? 0),
                                            height: Number(row.height ?? 0),
                                        },
                                        label: formatCell(row.entityString ?? row.entityId),
                                    }))}
                                    onPick={pickMarkRect}
                                />

                                {marksLoading ? (
                                    <span className="small text-secondary">Đang tải…</span>
                                ) : marks.length === 0 ? (
                                    <p className="small text-secondary mb-2 mt-2">Ảnh này chưa có vùng đánh dấu nào.</p>
                                ) : (
                                    <div className="table-responsive mt-2" style={{ maxHeight: '16rem', overflowY: 'auto' }}>
                                        <table className="table table-sm align-middle mb-2">
                                            <thead className="table-light">
                                                <tr>
                                                    <th scope="col">Vùng</th>
                                                    <th scope="col">Thực thể</th>
                                                    <th scope="col">x</th>
                                                    <th scope="col">y</th>
                                                    <th scope="col">Rộng</th>
                                                    <th scope="col">Cao</th>
                                                    <th scope="col">Ảnh cắt</th>
                                                    <th scope="col" />
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {marks.map((row, index) => (
                                                    <tr
                                                        key={`${String(row.id ?? index)}`}
                                                        className={markId !== '' && markId === String(row.id) ? 'table-primary' : undefined}
                                                    >
                                                        <td>{formatCell(row.id)}</td>
                                                        <td>{formatCell(row.entityString ?? row.entityId)}</td>
                                                        <td>{formatCell(row.x)}</td>
                                                        <td>{formatCell(row.y)}</td>
                                                        <td>{formatCell(row.width)}</td>
                                                        <td>{formatCell(row.height)}</td>
                                                        <td>{row.cropLink ? '✔' : '—'}</td>
                                                        <td className="text-end text-nowrap">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-link p-0 me-2"
                                                                onClick={() => editMark(row)}
                                                            >
                                                                Sửa
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-link text-danger p-0"
                                                                title="Bỏ vùng đánh dấu"
                                                                onClick={() => void removeMark(row)}
                                                            >
                                                                ✕
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                <div className="row g-2 mt-1">
                                    <div className="col-12">
                                        <FilterSelect
                                            id="admin-mark-entity"
                                            options={lookups.entities ?? []}
                                            value={markEntityId}
                                            placeholder="Chọn thực thể của vùng đánh dấu"
                                            remotePath="entities"
                                            remoteKey="entities"
                                            onChange={setMarkEntityId}
                                        />
                                    </div>
                                    {(['x', 'y', 'width', 'height'] as const).map(key => (
                                        <div className="col-6 col-md-3" key={key}>
                                            <label className="form-label small mb-1" htmlFor={`admin-mark-${key}`}>
                                                {key === 'x' ? 'x' : key === 'y' ? 'y' : key === 'width' ? 'Rộng' : 'Cao'}
                                            </label>
                                            <input
                                                id={`admin-mark-${key}`}
                                                type="number"
                                                className="form-control form-control-sm"
                                                value={markRect[key]}
                                                onChange={event =>
                                                    setMarkRect(previous => ({ ...previous, [key]: event.target.value }))
                                                }
                                            />
                                        </div>
                                    ))}
                                </div>

                                <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => void saveMark()}
                                        disabled={!markEntityId}
                                    >
                                        Lưu đánh dấu
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => {
                                            setMarkId('');
                                            setMarkEntityId('');
                                            setMarkRect({ x: '', y: '', width: '', height: '' });
                                            setMarksStatus('');
                                            setMarksFailed(false);
                                        }}
                                    >
                                        Bỏ toạ độ
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => void recropImageMarks()}
                                        disabled={marks.length === 0}
                                        title="Cắt lại ảnh nhỏ của tất cả vùng đánh dấu trên ảnh này"
                                    >
                                        Cắt lại ảnh nhỏ
                                    </button>
                                    {marksStatus && (
                                        <span className={`small ${marksFailed ? 'text-danger' : 'text-success'}`}>
                                            {marksStatus}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        {resource.key === 'entity-compositions' && selected != null && (
                            <div className="border-top mt-3 pt-3">
                                <h3 className="h6 mb-1">Các thực thể con</h3>
                                <p className="small text-secondary mb-2">
                                    Thực thể cha
                                    {selected.parentEntityId != null ? ` #${selected.parentEntityId}` : ''}: kéo thả
                                    để đổi thứ tự, bấm ✕ để bỏ, chọn thực thể để thêm vào cuối. Khi lưu, vị trí
                                    được đánh lại từ 1 và thay thế dữ liệu cũ.
                                </p>

                                {childrenLoading ? (
                                    <span className="small text-secondary">Đang tải…</span>
                                ) : children.length === 0 ? (
                                    <p className="small text-secondary mb-2">
                                        Thực thể này chưa có cấu tạo con nào.
                                    </p>
                                ) : (
                                    <ol className="example-words">
                                        {children.map((child, index) => (
                                            <li
                                                key={`${child.entityId}-${index}`}
                                                className={`example-words__item${
                                                    childDragIndex === index ? ' example-words__item--dragging' : ''
                                                }`}
                                                draggable
                                                onDragStart={() => setChildDragIndex(index)}
                                                onDragEnd={() => setChildDragIndex(null)}
                                                onDragOver={event => event.preventDefault()}
                                                onDrop={() => {
                                                    if (childDragIndex != null) {
                                                        moveChild(childDragIndex, index);
                                                    }
                                                    setChildDragIndex(null);
                                                }}
                                            >
                                                <span className="example-words__handle" title="Kéo để đổi thứ tự">
                                                    ⠿
                                                </span>
                                                <span className="example-words__order">{index + 1}.</span>
                                                <span className="example-words__label" title={child.label}>
                                                    {child.label}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-link text-danger p-0 ms-auto"
                                                    title="Bỏ thực thể con"
                                                    onClick={() => removeChild(index)}
                                                >
                                                    ✕
                                                </button>
                                            </li>
                                        ))}
                                    </ol>
                                )}

                                <div className="mt-2">
                                    <FilterSelect
                                        id="admin-composition-child-add"
                                        options={lookups.entitiesWithMeaning ?? lookups.entities ?? []}
                                        value={newChildEntity}
                                        disabled={childrenSaving}
                                        placeholder="Chọn thực thể con để thêm"
                                        remotePath="entities"
                                        remoteKey="entitiesWithMeaning"
                                        onChange={setNewChildEntity}
                                    />
                                </div>

                                <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => void addChild()}
                                        disabled={!newChildEntity || childrenSaving}
                                    >
                                        + Thêm thực thể con
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => void saveChildren()}
                                        disabled={childrenSaving}
                                    >
                                        {childrenSaving ? 'Đang lưu…' : 'Lưu cấu tạo'}
                                    </button>
                                    {childrenStatus && (
                                        <span className={`small ${childrenFailed ? 'text-danger' : 'text-success'}`}>
                                            {childrenStatus}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        {resource.key === 'structures' && selected != null && (
                            <div className="border-top mt-3 pt-3">
                                <h3 className="h6 mb-1">Cấu tạo con</h3>
                                <p className="small text-secondary mb-2">
                                    Các cấu tạo con của cấu tạo gốc
                                    {selected.id != null ? ` #${selected.id}` : ''}, xếp theo vị trí. Kéo thả
                                    dòng để đổi thứ tự, bấm ✕ để bỏ, sau đó bấm Lưu.
                                </p>

                                {componentsLoading ? (
                                    <span className="small text-secondary">Đang tải…</span>
                                ) : components.length === 0 ? (
                                    <p className="small text-secondary mb-2">Cấu tạo này chưa có cấu tạo con.</p>
                                ) : (
                                    <div className="table-responsive" style={{ maxHeight: '18rem', overflowY: 'auto' }}>
                                        <table className="table table-sm align-middle mb-2">
                                            <thead className="table-light">
                                                <tr>
                                                    <th scope="col" style={{ width: '1.5rem' }} />
                                                    <th scope="col">Vị trí</th>
                                                    <th scope="col">Cấu tạo con</th>
                                                    <th scope="col">Loại</th>
                                                    <th scope="col" />
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {components.map((component, index) => (
                                                    <tr
                                                        key={`${String(component.structureComponentId)}-${String(
                                                            component.classificationId,
                                                        )}-${index}`}
                                                        draggable
                                                        className={
                                                            componentDragIndex === index ? 'table-primary' : undefined
                                                        }
                                                        onDragStart={() => setComponentDragIndex(index)}
                                                        onDragEnd={() => setComponentDragIndex(null)}
                                                        onDragOver={event => event.preventDefault()}
                                                        onDrop={() => {
                                                            if (componentDragIndex != null) {
                                                                moveComponent(componentDragIndex, index);
                                                            }
                                                            setComponentDragIndex(null);
                                                        }}
                                                    >
                                                        <td className="text-secondary" style={{ cursor: 'grab' }} title="Kéo để đổi thứ tự">
                                                            ⠿
                                                        </td>
                                                        <td>{index + 1}</td>
                                                        <td>
                                                            <span className="nom-char-medium">
                                                                {formatCell(component.structureComponentCharacterString)}
                                                            </span>{' '}
                                                            <span className="text-secondary small">
                                                                #{formatCell(component.structureComponentId)}
                                                            </span>
                                                        </td>
                                                        <td className="text-nowrap">
                                                            {formatCell(component.classificationDescription)}
                                                        </td>
                                                        <td className="text-end">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-link text-danger p-0"
                                                                title="Bỏ cấu tạo con"
                                                                onClick={() => removeComponent(index)}
                                                            >
                                                                ✕
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                <div className="row g-2">
                                    <div className="col-12">
                                        <FilterSelect
                                            id="admin-structure-component-add"
                                            options={lookups.structures ?? []}
                                            value={newComponentId}
                                            disabled={componentsLoading}
                                            placeholder="Chọn cấu tạo con để thêm"
                                            remotePath="structures"
                                            remoteKey="structures"
                                            onChange={setNewComponentId}
                                        />
                                    </div>
                                    <div className="col-12">
                                        <FilterSelect
                                            id="admin-structure-component-classification"
                                            options={lookups.structureClassifications ?? []}
                                            value={newComponentClassification}
                                            disabled={componentsLoading}
                                            placeholder="Quan hệ (biểu âm / biểu ý…)"
                                            allowEmpty={false}
                                            onChange={setNewComponentClassification}
                                        />
                                    </div>
                                </div>

                                <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => void addComponent()}
                                        disabled={!newComponentId || componentsLoading}
                                    >
                                        + Thêm cấu tạo con
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() => void saveComponents()}
                                        disabled={componentsLoading}
                                    >
                                        {componentsLoading ? 'Đang lưu…' : 'Lưu cấu tạo con'}
                                    </button>
                                    {componentsStatus && (
                                        <span className={`small ${componentsFailed ? 'text-danger' : 'text-success'}`}>
                                            {componentsStatus}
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
