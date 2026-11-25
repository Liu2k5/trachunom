'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import GlyphShape from '@/components/GlyphShape';
import { IDS_OPERATORS, IDS_OPERATOR_HINTS, collectLeaves, normalizeIdsComponents, parseIdsTree } from '@/lib/ids';
import type { CompositionMatch, EntitySummary } from '@/lib/types';

type Candidate = {
    key: string;
    character: string;
    qngu: string;
    explanation: string;
    entityId?: number;
};

const MAX_CANDIDATES = 60;
const MAX_EXPANDED_PRONUNCIATIONS = 4;
const MAX_MATCHES = 12;
const SEARCH_DEBOUNCE_MS = 250;
const MATCH_DEBOUNCE_MS = 300;

/** Giữ lại các thực thể có cấu tạo ứng với đúng một chữ. */
function toCandidates(entities: EntitySummary[] | undefined): Candidate[] {
    const output: Candidate[] = [];
    (entities ?? []).forEach(entity => {
        const character = entity.hnomString ?? '';
        if (Array.from(character).length !== 1) {
            return;
        }
        const qngu = entity.qnguString ?? '';
        output.push({
            key: `${character}|${qngu}`,
            character,
            qngu,
            explanation: entity.explanationsString ?? '',
            entityId: entity.id,
        });
    });
    return output;
}

/**
 * Bảng soạn cấu tạo chữ (IDS) — tương đương `CompositionEditor` bản Vaadin:
 * chèn ký tự bao, tra chữ theo âm đọc để chèn vào công thức, và xem những chữ
 * đã có trong dữ liệu khớp với công thức đang soạn.
 */
export default function CompositionSearch({
    initialOpen = false,
    initialFormula = '',
}: {
    initialOpen?: boolean;
    initialFormula?: string;
}) {
    const router = useRouter();
    const [open, setOpen] = useState(initialOpen);
    const [formula, setFormula] = useState(initialFormula);
    const [qnguQuery, setQnguQuery] = useState('');
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [loading, setLoading] = useState(false);
    const [matches, setMatches] = useState<CompositionMatch[]>([]);
    const [loadingMatches, setLoadingMatches] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setOpen(initialOpen);
    }, [initialOpen]);

    const pronunciationTokens = qnguQuery.split(/\s+/).filter(token => token.length > 0);
    const activePronunciation = pronunciationTokens[0] ?? '';

    // Tra chữ theo âm đọc (debounce để không gọi liên tục khi đang gõ)
    useEffect(() => {
        if (!open || !activePronunciation) {
            setCandidates([]);
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);

        const timer = window.setTimeout(async () => {
            const merged = new Map<string, Candidate>();
            const collect = (entities: EntitySummary[] | undefined) => {
                toCandidates(entities).forEach(candidate => {
                    if (!merged.has(candidate.key)) {
                        merged.set(candidate.key, candidate);
                    }
                });
            };

            try {
                // 1) Truy vấn trực tiếp: âm đọc, chữ, hoặc chính công thức cấu tạo
                const direct = await fetch(`/api/search?q=${encodeURIComponent(activePronunciation)}&limit=60`)
                    .then(response => (response.ok ? (response.json() as Promise<EntitySummary[]>) : []))
                    .catch(() => []);
                collect(direct);

                // 2) Mở rộng: các âm đọc chứa chuỗi vừa gõ (ưu tiên chuỗi ngắn nhất)
                const lowered = activePronunciation.toLowerCase();
                const expanded = await fetch(`/api/pronunciations?contains=${encodeURIComponent(activePronunciation)}&limit=20`)
                    .then(response => (response.ok ? (response.json() as Promise<string[]>) : []))
                    .catch(() => []);
                const pronunciations = (expanded ?? [])
                    .filter(value => value.toLowerCase() !== lowered && value.toLowerCase().includes(lowered))
                    .sort((left, right) => left.length - right.length)
                    .slice(0, MAX_EXPANDED_PRONUNCIATIONS);

                for (const pronunciation of pronunciations) {
                    if (merged.size >= MAX_CANDIDATES) {
                        break;
                    }
                    const entities = await fetch(`/api/search?q=${encodeURIComponent(pronunciation)}&limit=60`)
                        .then(response => (response.ok ? (response.json() as Promise<EntitySummary[]>) : []))
                        .catch(() => []);
                    collect(entities);
                }

                if (!cancelled) {
                    setCandidates(Array.from(merged.values()).slice(0, MAX_CANDIDATES));
                }
            } catch {
                if (!cancelled) {
                    setCandidates([]);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }, SEARCH_DEBOUNCE_MS);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [activePronunciation, open]);

    // Dạng chuẩn của công thức: bộ phận đã đổi sang dạng theo vị trí (雨 → ⻗, 金 → 釒)
    const normalizedFormula = useMemo(() => normalizeIdsComponents(formula), [formula]);
    const parsedTree = useMemo(() => parseIdsTree(normalizedFormula), [normalizedFormula]);
    const leafCount = parsedTree ? collectLeaves(parsedTree).length : 0;
    const complete = parsedTree != null;

    // Tra những chữ đã có trong dữ liệu khớp với công thức
    useEffect(() => {
        if (!open || !complete || !normalizedFormula) {
            setMatches([]);
            return;
        }

        let cancelled = false;
        setLoadingMatches(true);
        const timer = window.setTimeout(async () => {
            const found = await fetch(
                `/api/compositions?ids=${encodeURIComponent(normalizedFormula)}&limit=${MAX_MATCHES}`,
            )
                .then(response => (response.ok ? (response.json() as Promise<CompositionMatch[]>) : []))
                .catch(() => []);
            if (!cancelled) {
                setMatches((found ?? []).filter(item => item != null));
                setLoadingMatches(false);
            }
        }, MATCH_DEBOUNCE_MS);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [normalizedFormula, complete, open]);

    /** Chèn ký tự vào vị trí con trỏ trong ô công thức (hoặc nối vào cuối). */
    const insert = (text: string) => {
        if (!text) {
            return;
        }
        const input = inputRef.current;
        const caretAvailable = input != null && document.activeElement === input && typeof input.selectionStart === 'number';
        if (!input || !caretAvailable) {
            setFormula(previous => previous + text);
            return;
        }
        const start = input.selectionStart ?? formula.length;
        const end = input.selectionEnd ?? start;
        const next = formula.slice(0, start) + text + formula.slice(end);
        setFormula(next);
        const caret = start + text.length;
        window.requestAnimationFrame(() => {
            input.focus();
            input.setSelectionRange(caret, caret);
        });
    };

    /** Bỏ âm đọc vừa chọn ở đầu xâu, giữ phần phía sau để tra tiếp. */
    const consumeActivePronunciation = () => {
        setQnguQuery(pronunciationTokens.slice(1).join(' '));
    };

    const removeLastCharacter = () => {
        setFormula(previous => Array.from(previous).slice(0, -1).join(''));
    };

    return (
        <section className="mb-4">
            <div className="section-head">
                <h2>Ghép cấu tạo chữ</h2>
                <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    aria-expanded={open}
                    onClick={() => setOpen(value => !value)}
                >
                    {open ? 'Ẩn bảng ghép' : 'Mở bảng ghép'}
                </button>
            </div>

            {!open && (
                <p className="text-secondary small mb-0">
                    Ghép các bộ thành chữ mới: chèn ký tự bao (⿰ ⿱ ⿲ …) và các bộ, rồi xem chữ nào đã có trong dữ liệu.
                </p>
            )}

            {open && (
                <div className="border rounded p-3">
                    {/* Hàng 1: ô công thức và các nút thao tác */}
                    <div className="d-flex flex-wrap align-items-end gap-2">
                        <div className="flex-grow-1" style={{ minWidth: '220px' }}>
                            <label className="form-label small mb-1" htmlFor="composition-formula">
                                Công thức cấu tạo
                            </label>
                            <input
                                id="composition-formula"
                                ref={inputRef}
                                className="form-control"
                                placeholder="⿰氵木"
                                value={formula}
                                onChange={event => setFormula(event.target.value)}
                            />
                            <div className="form-text">
                                Ký tự bao đứng trước, theo sau là các bộ — ví dụ ⿰氵木 (thuỷ + mộc).
                            </div>
                        </div>
                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={removeLastCharacter}
                            disabled={!formula}
                        >
                            ⌫ Xoá một ký tự
                        </button>
                        <button type="button" className="btn btn-outline-secondary" onClick={() => setFormula('')} disabled={!formula}>
                            Xoá hết
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={!formula.trim()}
                            onClick={() => router.push(`/search?q=${encodeURIComponent(formula.trim())}`)}
                        >
                            Tra xâu này
                        </button>
                    </div>

                    {/* Hàng 2: xem trước hình chữ ghép từ công thức */}
                    <div className="d-flex flex-wrap align-items-center gap-3 mt-3">
                        <div className="composition-preview" title="Xem trước cấu tạo">
                            {complete && normalizedFormula ? (
                                <GlyphShape ids={normalizedFormula} sizeEm={4} />
                            ) : (
                                <span className="text-secondary">—</span>
                            )}
                        </div>
                        <div className="small text-secondary" style={{ maxWidth: '26rem' }}>
                            Xem trước hình chữ ghép từ công thức. Bộ nào chưa có chữ hiển thị được sẽ
                            được tách tiếp thành các bộ con; phần không hiển thị được hiện dấu “—”.
                        </div>
                    </div>

                    {/* Hàng 3: bảng ký tự bao */}
                    <div className="d-flex flex-wrap gap-1 mt-3">
                        {IDS_OPERATORS.map(operator => (
                            <button
                                key={operator}
                                type="button"
                                className="btn btn-sm btn-outline-secondary nom-char-medium"
                                title={IDS_OPERATOR_HINTS[operator]}
                                onClick={() => insert(operator)}
                            >
                                {operator}
                            </button>
                        ))}
                    </div>

                    {/* Hàng 4: tra chữ theo âm đọc */}
                    <div className="mt-3">
                        <label className="form-label small mb-1" htmlFor="composition-pronunciation">
                            Tìm chữ theo âm đọc để chèn
                        </label>
                        <input
                            id="composition-pronunciation"
                            className="form-control"
                            placeholder="thuỷ mộc trời…"
                            value={qnguQuery}
                            onChange={event => setQnguQuery(event.target.value)}
                        />
                        <div className="form-text">
                            {pronunciationTokens.length > 1
                                ? `Đang tra “${activePronunciation}” — còn ${pronunciationTokens.length - 1} âm đọc phía sau`
                                : 'Có thể nhập nhiều âm đọc, cách nhau bằng dấu cách'}
                        </div>

                        <div className="d-flex flex-wrap gap-2 mt-2" style={{ maxHeight: '16em', overflowY: 'auto' }}>
                            {loading && <span className="small text-secondary">Đang tìm…</span>}
                            {!loading && activePronunciation && candidates.length === 0 && (
                                <span className="small text-secondary">
                                    Không tìm thấy chữ phù hợp cho âm “{activePronunciation}”.
                                </span>
                            )}
                            {!activePronunciation && (
                                <span className="small text-secondary">
                                    Gõ âm đọc của một bộ (ví dụ “thuỷ”, “mộc”) rồi bấm để chèn vào công thức.
                                </span>
                            )}
                            {candidates.map(candidate => (
                                <button
                                    key={candidate.key}
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary d-flex flex-column align-items-center"
                                    title={candidate.explanation || candidate.qngu}
                                    onClick={() => {
                                        insert(candidate.character);
                                        consumeActivePronunciation();
                                    }}
                                >
                                    <span className="nom-char-medium">{candidate.character}</span>
                                    <span className="small text-secondary">{candidate.qngu}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Hàng 5: chữ đã có khớp với công thức */}
                    <div className="mt-3">
                        <div className="small text-secondary mb-1">
                            {formula && !complete
                                ? 'Công thức còn thiếu bộ — chưa tra được chữ đã có.'
                                : `Chữ đã có trong dữ liệu${leafCount > 0 ? ` (${leafCount} bộ)` : ''}`}
                        </div>
                        {loadingMatches && <span className="small text-secondary">Đang tra…</span>}
                        {!loadingMatches && complete && matches.length === 0 && (
                            <span className="small text-secondary">Chưa có chữ nào trong dữ liệu khớp với cấu tạo này.</span>
                        )}
                        {matches.length > 0 && (
                            <span className="entity-strip">
                                {matches.map((match, index) => (
                                    <span key={`${match.character ?? 'x'}-${index}`} className="entity-strip__item">
                                        <Link
                                            className="entity-strip__link"
                                            href={match.entityId != null ? `/entity/${match.entityId}` : `/search?q=${encodeURIComponent(match.character ?? '')}`}
                                            title={match.ids}
                                        >
                                            <span className="nom-glyph nom-glyph--md">
                                                <span className="nom-glyph__qngu">{match.exact ? 'khớp' : 'gần'}</span>
                                                <span className="nom-glyph__hnom nom-char-medium">{match.character}</span>
                                            </span>
                                        </Link>
                                    </span>
                                ))}
                            </span>
                        )}
                        {normalizedFormula && normalizedFormula !== formula && (
                            <div className="small text-secondary mt-1">
                                Dạng chuẩn dùng để tra: <code className="nom-ids">{normalizedFormula}</code>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
