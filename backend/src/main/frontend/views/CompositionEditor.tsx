import {useEffect, useMemo, useRef, useState} from 'react';
import {useNavigate} from 'react-router';
import {Button, TextField} from '@vaadin/react-components';
import {findByQuery} from 'Frontend/generated/SearchEndpoint';
import {findCompositionMatches} from 'Frontend/generated/CompositionEndpoint';
import type CompositionMatchDto from 'Frontend/generated/com/liu/trachunom/dto/CompositionMatchDto';
import {findAllPronunciations} from 'Frontend/generated/QuocNguService';
import type EntityX from 'Frontend/generated/com/liu/trachunom/entity/entity/EntityX';
import {
    COMPOSITION_OPERATORS,
    COMPOSITION_OPERATOR_HINTS,
    CompositionPreview,
    applySubstitutions,
    collectCompositionSubIds,
    countCompositionLeaves,
    isCompositionComplete,
    nodeToIds,
    parseComposition,
} from 'Frontend/utils/compositionUtils';
import {correct} from 'Frontend/utils/inputUtils';
import {DrawStructure} from 'Frontend/utils/entityUtils';
// Dùng lại đánh giá khả năng hiển thị của trình duyệt/người dùng
import {inSupportedCjkRange} from 'Frontend/utils/displayTroubleshooter';

export {CompositionEditor};

export type {CompositionCandidate};

/** Một chữ (bộ) có thể chèn vào công thức cấu tạo. */
type CompositionCandidate = {
    key: string;
    character: string;
    qngu: string;
    explanation: string;
    entityId?: number;
};

const MAX_CANDIDATES = 60;
const MAX_EXPANDED_PRONUNCIATIONS = 4;
const MAX_COMPOSITION_MATCHES = 8;
/** Số cấu tạo con tra chữ đã có trong một lần soạn. */
const MAX_SUB_COMPOSITION_LOOKUPS = 12;
const SEARCH_DEBOUNCE_MS = 250;

/** Chỉ giữ lại các thực thể có cấu tạo ứng với đúng một chữ. */
function toCandidates(entities: (EntityX | undefined)[] | undefined): CompositionCandidate[] {
    const output: CompositionCandidate[] = [];
    (entities ?? []).forEach(entity => {
        if (!entity) {
            return;
        }
        const character = entity.structure?.character?.string ?? '';
        if (Array.from(character).length !== 1) {
            return;
        }
        const qngu = entity.pronunciationString ?? '';
        output.push({
            key: character + '|' + qngu,
            character,
            qngu,
            explanation: entity.explanationsString ?? '',
            entityId: entity.id,
        });
    });
    return output;
}

const halfWidthCharacters = 
    ['!', '\"', '#', '$', '%', '&', '\'', '(', ')', "*", "+", ",", "-", ".", "/", 
        "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", 
        ":", ";", "<", "=", ">", "?", "@", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
        'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '[', '\\', ']', '^', '_', '`', 
        'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
        'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z', '{', '|', '}', '~'];
const fullWidthCharacters = 
    ['！', '＂', '＃', '＄', '％', '＆', '＇', '（', '）', '＊', '＋', '，', '－', '．', '／', 
        '０', '１', '２', '３', '４', '５', '６', '７', '８', '９', 
        '：', '；', '＜', '＝', '＞', '？', '＠', 'Ａ', 'Ｂ', 'Ｃ', 'Ｄ', 'Ｅ', 'Ｆ', 'Ｇ', 'Ｈ', 'Ｉ', 'Ｊ', 
        'Ｋ', 'Ｌ', 'Ｍ', 'Ｎ', 'Ｏ', 'Ｐ', 'Ｑ', 'Ｒ', 'Ｓ', 'Ｔ', 'Ｕ', 'Ｖ', 'Ｗ', 'Ｘ', 'Ｙ', 'Ｚ', '［', '＼', '］', '＾', '＿', '｀', 
        'ａ', 'ｂ', 'ｃ', 'ｄ', 'ｅ', 'ｆ', 'ｇ', 'ｈ', 'ｉ', 'ｊ', 
        'ｋ', 'ｌ', 'ｍ', 'ｎ', 'ｏ', 'ｐ', 'ｑ', 'ｒ', 'ｓ', 'ｔ', 'ｕ', 'ｖ', 'ｗ', 'ｘ', 'ｙ', 'ｚ', '｛', '｜', '｝', '～'];

/**
 * Bộ soạn thảo cấu tạo chữ (IDS): tra chữ theo âm đọc để chèn vào công thức,
 * và dựng hình chữ trực tiếp từ công thức đã nhập.
 */
const CompositionEditor = ({onClose}: { onClose: () => void }) => {
    const navigate = useNavigate();

    const [preprocessedExpression, setPreprocessedExpression] = useState('');
    const [expression, setExpression] = useState('');
    const [previewSize, setPreviewSize] = useState(6);
    const [qnguQuery, setQnguQuery] = useState('');
    const [candidates, setCandidates] = useState<CompositionCandidate[]>([]);
    const [loading, setLoading] = useState(false);
    // Các chữ có sẵn khớp với cấu tạo đang soạn (ưu tiên khớp chính xác)
    const [matches, setMatches] = useState<CompositionMatchDto[]>([]);
    // Cấu tạo con -> chữ đã có trong dữ liệu, dùng để hiển thị thay thế trong phần xem trước
    const [substitutions, setSubstitutions] = useState<Map<string, string>>(() => new Map());
    // Tăng mỗi khi người dùng đổi mức hiển thị CJK trong DisplayTroubleshooter
    const [displayTick, setDisplayTick] = useState(0);

    // TextField của Vaadin không export type cho instance, nên dùng any cho ref
    const expressionRef = useRef<any>(null);

    // Dạng thu gọn của công thức: mỗi cấu tạo con đã có chữ trong dữ liệu được thay
    // bằng chính chữ đó, nên ⿰方⿷匚王 trở thành ⿰方匡 và tra ra được 𣃱.
    const normalizedIds = useMemo(() => {
        const tree = parseComposition(expression);
        if (!tree) {
            return '';
        }
        const substituted = applySubstitutions(tree, substitutions);
        return substituted ? nodeToIds(substituted) : '';
    }, [expression, substitutions]);

    // Danh sách âm đọc tải một lần, dùng để mở rộng truy vấn gõ dở
    const pronunciations = useRef<string[]>([]);

    useEffect(() => {
        // DisplayTroubleshooter phát sự kiện này sau khi lưu mức hiển thị CJK mới
        const handle = () => setDisplayTick(tick => tick + 1);
        window.addEventListener('cjkExtChanged', handle);
        return () => window.removeEventListener('cjkExtChanged', handle);
    }, []);

    useEffect(() => {
        let cancelled = false;
        findAllPronunciations()
            .then(list => {
                if (!cancelled) {
                    pronunciations.current = (list ?? []).filter((item): item is string => !!item);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    pronunciations.current = [];
                }
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // Xâu âm đọc có thể gồm nhiều âm cách nhau bằng dấu cách; chỉ tra âm đầu tiên
    const pronunciationTokens = qnguQuery.split(/\s+/).filter(token => token.length > 0);
    const activePronunciation = pronunciationTokens[0] ?? '';

    // Tra chữ theo âm đọc (debounce để tránh gọi liên tục khi đang gõ)
    useEffect(() => {
        const rawQuery = activePronunciation;
        if (!rawQuery) {
            setCandidates([]);
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);

        const timer = window.setTimeout(async () => {
            const merged = new Map<string, CompositionCandidate>();
            const collect = (entities: (EntityX | undefined)[] | undefined) => {
                toCandidates(entities).forEach(candidate => {
                    if (!merged.has(candidate.key)) {
                        merged.set(candidate.key, candidate);
                    }
                });
            };

            try {
                const corrected = correct(rawQuery);
                // 1) Truy vấn trực tiếp: âm đọc, chữ, hoặc chính công thức cấu tạo
                collect(await findByQuery(corrected));

                // 2) Mở rộng: các âm đọc chứa chuỗi vừa gõ (ưu tiên chuỗi ngắn nhất)
                const lowered = corrected.toLowerCase();
                const expanded = pronunciations.current
                    .filter(pronunciation => pronunciation.toLowerCase().includes(lowered)
                        && pronunciation.toLowerCase() !== lowered)
                    .sort((left, right) => left.length - right.length)
                    .slice(0, MAX_EXPANDED_PRONUNCIATIONS);

                for (const pronunciation of expanded) {
                    if (merged.size >= MAX_CANDIDATES) {
                        break;
                    }
                    collect(await findByQuery(pronunciation));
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
    }, [activePronunciation]);

    useEffect(() => {
        // Chuyển các ký tự nửa rộng sang toàn rộng để tránh lỗi hiển thị
        const converted = Array.from(preprocessedExpression).map(char => {
            const index = halfWidthCharacters.indexOf(char);
            return index >= 0 ? fullWidthCharacters[index] : char;
        }).join('');
        if (converted !== expression) {
            setExpression(converted);
        }
    }, [preprocessedExpression]);

    // Tra cứu chữ đã có trong dữ liệu theo xâu IDS đang soạn
    useEffect(() => {
        const tree = parseComposition(expression);
        // Dùng dạng thu gọn: cấu tạo con nào đã có chữ thì thay bằng chính chữ đó,
        // để ⿰方⿷匚王 nhận ra 𣃱 (chữ có ids là ⿰方匡).
        const value = normalizedIds || expression.trim();
        const hasOperator = Array.from(value).some(token => COMPOSITION_OPERATORS.includes(token));
        // Công thức còn thiếu bộ thì hiển thị cấu tạo kèm ô trống, không tra cứu chữ đã có
        if (!value || !hasOperator || !isCompositionComplete(tree)) {
            setMatches([]);
            return;
        }

        const rawValue = expression.trim();
        let cancelled = false;
        const timer = window.setTimeout(async () => {
            const collect = async (query: string): Promise<CompositionMatchDto[]> => {
                try {
                    const results = await findCompositionMatches(query, MAX_COMPOSITION_MATCHES);
                    return (results ?? []).filter((item): item is CompositionMatchDto => item != null);
                } catch {
                    return [];
                }
            };

            let found = await collect(value);
            if (cancelled) {
                return;
            }
            // Dạng thu gọn không cho chữ hiển thị được thì thử lại đúng xâu người dùng đã nhập
            const hasDisplayableExact = found.some(item => {
                if (!item.exact) {
                    return false;
                }
                const codePoint = item.unicode ?? item.character?.codePointAt(0);
                return codePoint != null && inSupportedCjkRange(codePoint);
            });
            if (!hasDisplayableExact && rawValue && rawValue !== value) {
                found = [...found, ...await collect(rawValue)];
                if (cancelled) {
                    return;
                }
            }
            setMatches(found);
        }, 300);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [expression, normalizedIds]);

    // Trong các chữ tìm được, chỉ dùng chữ mà mức hiển thị hiện tại
    // (cookie cjkExt, đổi trong DisplayTroubleshooter) hiển thị được.
    const substituteMatch = useMemo(() => {
        for (const match of matches) {
            const codePoint = match.unicode ?? match.character?.codePointAt(0);
            if (codePoint == null) {
                continue;
            }
            if (inSupportedCjkRange(codePoint)) {
                return match;
            }
        }
        return undefined;
        // displayTick: đổi mức hiển thị thì phải chọn lại
    }, [matches, displayTick]);

    // Xâu IDS của các cấu tạo con (bỏ qua cấu tạo gốc — phần đó do substituteMatch lo)
    const subCompositionIds = useMemo(() => {
        const tree = parseComposition(expression);
        if (!tree) {
            return [] as string[];
        }
        const ids = collectCompositionSubIds(tree).slice(1);
        return Array.from(new Set(ids)).slice(0, MAX_SUB_COMPOSITION_LOOKUPS);
    }, [expression]);

    const subCompositionKey = subCompositionIds.join('\u0000');

    // Tra chữ đã có cho từng cấu tạo con: chỉ nhận khớp chính xác ids và hiển thị được,
    // còn lại thì giữ nguyên hình dựng từ các bộ để đảm bảo đọc được.
    useEffect(() => {
        if (subCompositionIds.length === 0) {
            setSubstitutions(new Map());
            return;
        }

        let cancelled = false;
        const timer = window.setTimeout(async () => {
            const found = new Map<string, string>();
            for (const ids of subCompositionIds) {
                try {
                    const results = await findCompositionMatches(ids, MAX_COMPOSITION_MATCHES);
                    for (const result of results ?? []) {
                        if (!result || !result.exact || !result.character) {
                            continue;
                        }
                        const codePoint = result.unicode ?? result.character.codePointAt(0);
                        if (codePoint == null || !inSupportedCjkRange(codePoint)) {
                            continue;
                        }
                        found.set(ids, result.character);
                        break;
                    }
                } catch {
                    // Bỏ qua cấu tạo con tra lỗi, vẫn dựng hình từ các bộ
                }
                if (cancelled) {
                    return;
                }
            }
            setSubstitutions(found);
        }, 300);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
        // subCompositionKey: danh sách cấu tạo con dưới dạng chuỗi để so sánh deps
        // displayTick: đổi mức hiển thị thì phải chọn lại chữ thay thế
    }, [subCompositionKey, displayTick]);

    // Có chữ khớp nhưng đều quá mới so với mức hiển thị -> giữ hình dựng từ cấu tạo
    const matchedButNotDisplayable = matches.length > 0 && substituteMatch == null;

    /** Chèn ký tự vào vị trí con trỏ của ô công thức (hoặc nối vào cuối). */
    const insert = (text: string) => {
        if (!text) {
            return;
        }

        const input = (expressionRef.current as any)?.inputElement as HTMLInputElement | undefined;
        const caretAvailable = input != null
            && document.activeElement === input
            && typeof input.selectionStart === 'number';

        if (!input || !caretAvailable) {
            setPreprocessedExpression(previous => previous + text);
            return;
        }

        const start = input.selectionStart ?? expression.length;
        const end = input.selectionEnd ?? start;
        const next = preprocessedExpression.slice(0, start) + text + preprocessedExpression.slice(end);
        setPreprocessedExpression(next);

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
        setPreprocessedExpression(previous => Array.from(previous).slice(0, -1).join(''));
    };

    const searchComposedCharacter = () => {
        const composition = preprocessedExpression.trim();
        if (!composition) {
            return;
        }
        navigate(`/search?query=${encodeURIComponent(composition)}`);
    };

    const parsedNode = parseComposition(preprocessedExpression);
    const leafCount = countCompositionLeaves(parsedNode);
    const hasExpression = preprocessedExpression.trim().length > 0;

    return (
        <div
            style={{
                marginTop: 'var(--lumo-space-s)',
                padding: 'var(--lumo-space-m)',
                border: '1px solid var(--lumo-contrast-10pct)',
                borderRadius: 'var(--lumo-border-radius-l)',
                backgroundColor: 'var(--lumo-base-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--lumo-space-s)',
                boxSizing: 'border-box',
            }}
        >
            {/* Hàng 1: ô công thức và các nút thao tác */}
            <div style={{display: 'flex', gap: 'var(--lumo-space-s)', alignItems: 'flex-end', flexWrap: 'wrap'}}>
                <TextField
                    ref={expressionRef as any}
                    label='Công thức cấu tạo'
                    placeholder='⿰氵木'
                    helperText='Ký tự bao đứng trước, theo sau là các bộ — ví dụ ⿰氵木 (thuỷ + mộc)'
                    value={preprocessedExpression}
                    onInput={(event: any) => setPreprocessedExpression(event.target.value)}
                    style={{flex: '1 1 280px', minWidth: '220px'}}
                    clearButtonVisible
                />
                <Button theme='tertiary' onClick={removeLastCharacter} disabled={!hasExpression}>
                    ⌫ Xoá một ký tự
                </Button>
                <Button theme='tertiary' onClick={() => setExpression('')} disabled={!hasExpression}>
                    Xoá hết
                </Button>
                <Button theme='primary' onClick={searchComposedCharacter} disabled={!hasExpression}>
                    Tìm chữ này
                </Button>
                <Button theme='tertiary' onClick={onClose}>
                    Đóng
                </Button>
            </div>

            {/* Hàng 2: bảng ký tự cấu tạo */}
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 'var(--lumo-space-xs)'}}>
                {COMPOSITION_OPERATORS.map(operator => (
                    <Button
                        key={operator}
                        theme='secondary small'
                        title={COMPOSITION_OPERATOR_HINTS[operator]}
                        onClick={() => insert(operator)}
                        style={{fontSize: 'var(--lumo-font-size-l)', minWidth: '2.4em'}}
                    >
                        {operator}
                    </Button>
                ))}
            </div>

            {/* Hàng 3: tra chữ theo âm đọc + xem trước */}
            <div style={{display: 'flex', gap: 'var(--lumo-space-m)', alignItems: 'flex-start', flexWrap: 'wrap'}}>
                <div style={{flex: '1 1 320px', minWidth: '260px'}}>
                    <TextField
                        label='Tìm chữ theo âm đọc để chèn'
                        placeholder='thuỷ mộc trời…'
                        helperText={pronunciationTokens.length > 1
                            ? `Đang tra “${activePronunciation}” — còn ${pronunciationTokens.length - 1} âm đọc phía sau`
                            : 'Có thể nhập nhiều âm đọc, cách nhau bằng dấu cách'}
                        value={qnguQuery}
                        onInput={(event: any) => setQnguQuery(event.target.value)}
                        style={{width: '100%'}}
                        clearButtonVisible
                    />
                    <div
                        style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 'var(--lumo-space-xs)',
                            marginTop: 'var(--lumo-space-s)',
                            maxHeight: '16em',
                            overflowY: 'auto',
                        }}
                    >
                        {loading && (
                            <span style={{fontSize: 'var(--lumo-font-size-s)', color: 'var(--lumo-secondary-text-color)'}}>
                                Đang tìm…
                            </span>
                        )}
                        {!loading && activePronunciation && candidates.length === 0 && (
                            <span style={{fontSize: 'var(--lumo-font-size-s)', color: 'var(--lumo-secondary-text-color)'}}>
                                Không tìm thấy chữ phù hợp cho âm “{activePronunciation}”.
                            </span>
                        )}
                        {!activePronunciation && (
                            <span style={{fontSize: 'var(--lumo-font-size-s)', color: 'var(--lumo-secondary-text-color)'}}>
                                Gõ âm đọc của một bộ (ví dụ “thuỷ”, “mộc”) rồi bấm để chèn vào công thức.
                            </span>
                        )}
                        {candidates.map(candidate => (
                            <Button
                                key={candidate.key}
                                theme='tertiary small'
                                title={candidate.explanation || candidate.qngu}
                                onClick={() => {
                                    insert(candidate.character);
                                    // Chọn xong chữ cho âm đầu thì bỏ âm đó, giữ các âm phía sau
                                    consumeActivePronunciation();
                                }}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    lineHeight: 1.1,
                                    minWidth: '3em',
                                }}
                            >
                                <span style={{fontSize: 'var(--lumo-font-size-xl)'}}>{candidate.character}</span>
                                <span style={{
                                    fontSize: 'var(--lumo-font-size-xs)',
                                    color: 'var(--lumo-secondary-text-color)',
                                }}>
                                    {candidate.qngu}
                                </span>
                            </Button>
                        ))}
                    </div>
                </div>

                <div style={{flex: '0 0 auto'}}>
                    <div style={{
                        display: 'flex',
                        gap: 'var(--lumo-space-xs)',
                        alignItems: 'center',
                        marginBottom: 'var(--lumo-space-xs)',
                    }}>
                        <span style={{fontSize: 'var(--lumo-font-size-s)', color: 'var(--lumo-secondary-text-color)'}}>
                            Xem trước {leafCount > 0 ? `(${leafCount} bộ)` : ''}
                            {substituteMatch ? ` — đã có: ${substituteMatch.character}` : ''}
                            {matchedButNotDisplayable
                                ? ` — có ${matches[0]?.character ?? ''} nhưng ngoài mức hiển thị, giữ bản dựng`
                                : ''}
                        </span>
                        <Button
                            theme='tertiary small'
                            onClick={() => setPreviewSize(size => Math.max(3, size - 1))}
                            disabled={previewSize <= 3}
                        >
                            A−
                        </Button>
                        <span style={{fontSize: 'var(--lumo-font-size-s)'}}>{previewSize}em</span>
                        <Button
                            theme='tertiary small'
                            onClick={() => setPreviewSize(size => Math.min(12, size + 1))}
                            disabled={previewSize >= 12}
                        >
                            A+
                        </Button>
                    </div>
                    {substituteMatch != null && (
                        // Dùng lại bộ dựng chữ của ứng dụng để hình dạng khớp với kết quả tìm kiếm;
                        // chữ có ids nhưng chưa có cấu tạo thì hiển thị thẳng ký tự.
                        <div
                            title='Cấu tạo này đã có trong dữ liệu'
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: 'var(--lumo-space-s)',
                                background: 'var(--lumo-contrast-5pct)',
                                borderRadius: 'var(--lumo-border-radius-m)',
                                // DrawStructure vẽ trong khung 1em, nên chỉ cần đổi font-size để phóng to
                                fontSize: `${previewSize}em`,
                                lineHeight: 1,
                                boxSizing: 'border-box',
                            }}
                        >
                            {substituteMatch.structureId != null
                                ? <DrawStructure
                                    structureId={substituteMatch.structureId}
                                    key={substituteMatch.structureId}
                                />
                                : substituteMatch.character}
                        </div>
                    )}
                    {/* Giữ luôn mounted để không phải nạp lại dữ liệu cấu tạo mỗi lần đổi qua lại */}
                    <div style={{display: substituteMatch != null ? 'none' : undefined}}>
                        <CompositionPreview
                            expression={expression}
                            sizeEm={previewSize}
                            substitutions={substitutions}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
