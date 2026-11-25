'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type CharacterFields = {
    unicode?: number;
    ids?: string;
    additionalStrokeNumber?: number;
    totalStrokeNumber?: number;
};

type EntityEditorProps = {
    entityId: number;
    description?: string;
    compound: boolean;
    attested: boolean;
    standardised: boolean;
    character?: CharacterFields;
};

/** Đọc số từ ô nhập: rỗng thì coi như không gửi lên. */
function numberOrUndefined(value: string): number | undefined {
    const trimmed = value.trim();
    if (trimmed === '') {
        return undefined;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Biểu mẫu cập nhật từ điển cho một thực thể: mô tả, trạng thái, và thông tin
 * chữ (xâu IDS, số nét). Chỉ hiển thị khi backend bật API cập nhật.
 */
export default function EntityEditor({
    entityId,
    description,
    compound,
    attested,
    standardised,
    character,
}: EntityEditorProps) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [failed, setFailed] = useState(false);

    const [draftDescription, setDraftDescription] = useState(description ?? '');
    const [draftCompound, setDraftCompound] = useState(compound);
    const [draftAttested, setDraftAttested] = useState(attested);
    const [draftStandardised, setDraftStandardised] = useState(standardised);
    const [draftIds, setDraftIds] = useState(character?.ids ?? '');
    const [draftAdditionalStroke, setDraftAdditionalStroke] = useState(
        character?.additionalStrokeNumber != null ? String(character.additionalStrokeNumber) : '',
    );
    const [draftTotalStroke, setDraftTotalStroke] = useState(
        character?.totalStrokeNumber != null ? String(character.totalStrokeNumber) : '',
    );

    const canEditCharacter = character?.unicode != null;

    const save = async () => {
        setSaving(true);
        setMessage('');
        setFailed(false);
        try {
            const entityResponse = await fetch(`/api/update/entities/${entityId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    description: draftDescription,
                    compound: draftCompound,
                    attested: draftAttested,
                    standardised: draftStandardised,
                }),
            });
            if (!entityResponse.ok) {
                const payload = (await entityResponse.json().catch(() => ({}))) as { error?: string };
                throw new Error(payload.error || 'Không cập nhật được thực thể');
            }

            if (canEditCharacter) {
                const characterResponse = await fetch(`/api/update/characters/${character!.unicode}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ids: draftIds,
                        additionalStrokeNumber: numberOrUndefined(draftAdditionalStroke),
                        totalStrokeNumber: numberOrUndefined(draftTotalStroke),
                    }),
                });
                if (!characterResponse.ok) {
                    const payload = (await characterResponse.json().catch(() => ({}))) as { error?: string };
                    throw new Error(payload.error || 'Không cập nhật được chữ');
                }
            }

            setMessage('Đã lưu thay đổi.');
            router.refresh();
        } catch (error) {
            setFailed(true);
            setMessage(error instanceof Error ? error.message : 'Không lưu được thay đổi');
        } finally {
            setSaving(false);
        }
    };

    return (
        <section>
            <div className="section-head">
                <h2>Chỉnh sửa</h2>
                <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    aria-expanded={open}
                    onClick={() => setOpen(value => !value)}
                >
                    {open ? 'Đóng biểu mẫu' : 'Sửa mục từ'}
                </button>
            </div>

            {open && (
                <form
                    className="border rounded p-3"
                    onSubmit={event => {
                        event.preventDefault();
                        void save();
                    }}
                >
                    <div className="mb-3">
                        <label className="form-label small mb-1" htmlFor="entity-description">
                            Mô tả
                        </label>
                        <textarea
                            id="entity-description"
                            className="form-control"
                            rows={3}
                            value={draftDescription}
                            onChange={event => setDraftDescription(event.target.value)}
                        />
                    </div>

                    <div className="d-flex flex-wrap gap-3 mb-3">
                        <div className="form-check">
                            <input
                                id="entity-compound"
                                className="form-check-input"
                                type="checkbox"
                                checked={draftCompound}
                                onChange={event => setDraftCompound(event.target.checked)}
                            />
                            <label className="form-check-label small" htmlFor="entity-compound">
                                Từ ghép
                            </label>
                        </div>
                        <div className="form-check">
                            <input
                                id="entity-attested"
                                className="form-check-input"
                                type="checkbox"
                                checked={draftAttested}
                                onChange={event => setDraftAttested(event.target.checked)}
                            />
                            <label className="form-check-label small" htmlFor="entity-attested">
                                Có chứng thực
                            </label>
                        </div>
                        <div className="form-check">
                            <input
                                id="entity-standardised"
                                className="form-check-input"
                                type="checkbox"
                                checked={draftStandardised}
                                onChange={event => setDraftStandardised(event.target.checked)}
                            />
                            <label className="form-check-label small" htmlFor="entity-standardised">
                                Đã chuẩn hoá
                            </label>
                        </div>
                    </div>

                    {canEditCharacter && (
                        <fieldset className="mb-3">
                            <legend className="small text-secondary mb-2">
                                Thông tin chữ U+{character!.unicode!.toString(16).toUpperCase()}
                            </legend>
                            <div className="row g-2">
                                <div className="col-12 col-md-6">
                                    <label className="form-label small mb-1" htmlFor="character-ids">
                                        Xâu IDS
                                    </label>
                                    <input
                                        id="character-ids"
                                        className="form-control nom-ids"
                                        placeholder="⿰氵木"
                                        value={draftIds}
                                        onChange={event => setDraftIds(event.target.value)}
                                    />
                                </div>
                                <div className="col-6 col-md-3">
                                    <label className="form-label small mb-1" htmlFor="character-additional">
                                        Số nét phụ
                                    </label>
                                    <input
                                        id="character-additional"
                                        className="form-control"
                                        type="number"
                                        value={draftAdditionalStroke}
                                        onChange={event => setDraftAdditionalStroke(event.target.value)}
                                    />
                                </div>
                                <div className="col-6 col-md-3">
                                    <label className="form-label small mb-1" htmlFor="character-total">
                                        Tổng số nét
                                    </label>
                                    <input
                                        id="character-total"
                                        className="form-control"
                                        type="number"
                                        value={draftTotalStroke}
                                        onChange={event => setDraftTotalStroke(event.target.value)}
                                    />
                                </div>
                            </div>
                        </fieldset>
                    )}

                    <div className="d-flex align-items-center gap-2">
                        <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                            {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
                        </button>
                        {message && (
                            <span className={`small ${failed ? 'text-danger' : 'text-success'}`}>{message}</span>
                        )}
                    </div>
                </form>
            )}
        </section>
    );
}
