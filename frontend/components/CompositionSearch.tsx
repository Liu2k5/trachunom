'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import GlyphShape from '@/components/GlyphShape';
import { useI18n } from '@/components/I18nProvider';
import { IDS_OPERATORS, collectLeaves, normalizeIdsComponents, parseIdsTree } from '@/lib/ids';
import { IDS_OPERATOR_KEY } from '@/lib/i18n';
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
    const { t } = useI18n();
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
                <h2>{t('compose.heading')}</h2>
                <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    aria-expanded={open}
                    onClick={() => setOpen(value => !value)}
                >
                    {open ? t('compose.hide') : t('compose.show')}
                </button>
            </div>

            {!open && <p className="text-secondary small mb-0">{t('compose.intro')}</p>}

            {open && (
                <div className="border rounded p-3">
                    {/* Hàng 1: ô công thức và các nút thao tác */}
                    <div className="d-flex flex-wrap align-items-end gap-2">
                        <div className="flex-grow-1" style={{ minWidth: '220px' }}>
                            <label className="form-label small mb-1" htmlFor="composition-formula">
                                {t('compose.formulaLabel')}
                            </label>
                            <input
                                id="composition-formula"
                                ref={inputRef}
                                className="form-control"
                                placeholder={t('compose.formulaPlaceholder')}
                                value={formula}
                                onChange={event => setFormula(event.target.value)}
                            />
                            <div className="form-text">{t('compose.formulaHint')}</div>
                        </div>
                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={removeLastCharacter}
                            disabled={!formula}
                        >
                            {t('compose.removeOne')}
                        </button>
                        <button type="button" className="btn btn-outline-secondary" onClick={() => setFormula('')} disabled={!formula}>
                            {t('compose.clearAll')}
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={!formula.trim()}
                            onClick={() => router.push(`/search?q=${encodeURIComponent(formula.trim())}`)}
                        >
                            {t('compose.searchFormula')}
                        </button>
                    </div>

                    {/* Hàng 2: xem trước hình chữ ghép từ công thức */}
                    <div className="d-flex flex-wrap align-items-center gap-3 mt-3">
                        <div className="composition-preview" title={t('compose.previewTitle')}>
                            {complete && normalizedFormula ? (
                                <GlyphShape ids={normalizedFormula} sizeEm={4} />
                            ) : (
                                <span className="text-secondary">—</span>
                            )}
                        </div>
                        <div className="small text-secondary" style={{ maxWidth: '26rem' }}>
                            {t('compose.previewHint')}
                        </div>
                    </div>

                    {/* Hàng 3: bảng ký tự bao */}
                    <div className="d-flex flex-wrap gap-1 mt-3">
                        {IDS_OPERATORS.map(operator => (
                            <button
                                key={operator}
                                type="button"
                                className="btn btn-sm btn-outline-secondary nom-char-medium"
                                title={`${operator} — ${t(IDS_OPERATOR_KEY[operator] ?? 'ids.op.horizontal')}`}
                                onClick={() => insert(operator)}
                            >
                                {operator}
                            </button>
                        ))}
                    </div>

                    {/* Hàng 4: tra chữ theo âm đọc */}
                    <div className="mt-3">
                        <label className="form-label small mb-1" htmlFor="composition-pronunciation">
                            {t('compose.findLabel')}
                        </label>
                        <input
                            id="composition-pronunciation"
                            className="form-control"
                            placeholder={t('compose.pronunciationPlaceholder')}
                            value={qnguQuery}
                            onChange={event => setQnguQuery(event.target.value)}
                        />
                        <div className="form-text">
                            {pronunciationTokens.length > 1
                                ? t('compose.pronunciationMulti', {
                                      current: activePronunciation,
                                      remaining: pronunciationTokens.length - 1,
                                  })
                                : t('compose.pronunciationHint')}
                        </div>

                        <div className="d-flex flex-wrap gap-2 mt-2" style={{ maxHeight: '16em', overflowY: 'auto' }}>
                            {loading && <span className="small text-secondary">{t('compose.searching')}</span>}
                            {!loading && activePronunciation && candidates.length === 0 && (
                                <span className="small text-secondary">
                                    {t('compose.noCandidate', { pronunciation: activePronunciation })}
                                </span>
                            )}
                            {!activePronunciation && (
                                <span className="small text-secondary">{t('compose.pronunciationPrompt')}</span>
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
                                ? t('compose.formulaIncomplete')
                                : leafCount > 0
                                  ? t('compose.existingCharsCount', { count: leafCount })
                                  : t('compose.existingChars')}
                        </div>
                        {loadingMatches && <span className="small text-secondary">{t('compose.searchingMatches')}</span>}
                        {!loadingMatches && complete && matches.length === 0 && (
                            <span className="small text-secondary">{t('compose.noMatches')}</span>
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
                                                <span className="nom-glyph__qngu">
                                                    {match.exact ? t('compose.matchExact') : t('compose.matchNear')}
                                                </span>
                                                <span className="nom-glyph__hnom nom-char-medium">{match.character}</span>
                                            </span>
                                        </Link>
                                    </span>
                                ))}
                            </span>
                        )}
                        {normalizedFormula && normalizedFormula !== formula && (
                            <div className="small text-secondary mt-1">
                                {t('compose.normalized')} <code className="nom-ids">{normalizedFormula}</code>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
