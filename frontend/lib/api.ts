import type {
    ApiConfig,
    CharacterInfo,
    CharacterUpdatePayload,
    CompositionMatch,
    EntityDetail,
    EntityEvolutionBranch,
    EntityEvolutionDto,
    EntitySummary,
    EntityUpdatePayload,
    ExampleDto,
    PronunciationEvolutionNode,
    StructureNode,
    StructureSummary,
} from '@/lib/types';

/** Địa chỉ backend Spring Boot (có thể ghi đè bằng biến môi trường BACKEND_URL). */
const BACKEND_URL = process.env.BACKEND_URL ?? 'https://api.nom.ap.vn/trachu';

function unicodeCharacterFromHexQuery(query: string): string | undefined {
    const trimmed = query.trim();
    const match =
        /^(?:U\+|0X)([0-9A-F]{1,6})$/i.exec(trimmed) ??
        (/^[0-9A-F]{4,6}$/i.test(trimmed) ? [trimmed, trimmed] : null);
    if (!match) {
        return undefined;
    }

    const codePoint = Number.parseInt(match[1], 16);
    if (codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
        return undefined;
    }
    return String.fromCodePoint(codePoint);
}

async function getJson<T>(path: string): Promise<T | null> {
    const response = await fetch(`${BACKEND_URL}${path}`, { cache: 'no-store' });
    if (response.status === 404) {
        return null;
    }
    if (!response.ok) {
        throw new Error(`Backend trả về ${response.status} cho ${path}`);
    }
    return (await response.json()) as T;
}

/** Gửi dữ liệu cập nhật (PUT) tới backend và trả về bản ghi sau khi lưu. */
async function putJson<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${BACKEND_URL}${path}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body ?? {}),
        cache: 'no-store',
    });
    if (!response.ok) {
        // Đọc thông báo lỗi của backend để hiển thị lại cho người dùng
        const detail = await response.text().catch(() => '');
        throw new Error(detail?.trim() || `Backend trả về ${response.status} cho ${path}`);
    }
    return (await response.json()) as T;
}

/** Cấu hình API: chức năng cập nhật từ điển có đang mở hay không. */
export async function getApiConfig(): Promise<ApiConfig> {
    return (await getJson<ApiConfig>('/api/config')) ?? {};
}

/** Cập nhật mô tả / trạng thái của một thực thể. */
export async function updateEntity(id: number, payload: EntityUpdatePayload): Promise<void> {
    await putJson(`/api/update/entities/${id}`, payload);
}

/** Cập nhật xâu IDS / số nét của một chữ. */
export async function updateCharacter(unicode: number, payload: CharacterUpdatePayload): Promise<void> {
    await putJson(`/api/update/characters/${unicode}`, payload);
}

/** Tra cứu theo quốc ngữ, chữ Nôm hoặc âm đọc. */
export async function searchEntities(query: string): Promise<EntitySummary[]> {
    const trimmed = query.trim();
    if (!trimmed) {
        return [];
    }
    const searchTerm = unicodeCharacterFromHexQuery(trimmed) ?? trimmed;
    const results = await getJson<EntitySummary[]>(`/api/search?q=${encodeURIComponent(searchTerm)}`);
    return (results ?? []).filter((item): item is EntitySummary => item != null);
}

/** Lấy ngẫu nhiên một câu ví dụ chữ Nôm từ tư liệu. */
export async function getRandomExample(): Promise<ExampleDto | null> {
    return getJson<ExampleDto>('/api/examples/random');
}

/** Chi tiết một thực thể (trả undefined nếu không tồn tại). */
export async function getEntity(id: string): Promise<EntityDetail | undefined> {
    const entity = await getJson<EntityDetail>(`/api/entities/${encodeURIComponent(id)}`);
    return entity ?? undefined;
}

/** Cấu tạo của một chữ: ký tự bao, xâu IDS và các bộ trực tiếp. */
export async function getStructure(id: number): Promise<StructureSummary | undefined> {
    const structure = await getJson<StructureSummary>(`/api/structures/${id}`);
    return structure ?? undefined;
}

/** Cây cấu tạo của một chữ (đệ quy, kèm phân loại từng bộ). */
export async function getStructureTree(id: number): Promise<StructureNode | undefined> {
    const tree = await getJson<StructureNode>(`/api/structures/${id}/tree`);
    return tree ?? undefined;
}

/** Cây diễn biến âm đọc của một cách đọc (các âm trước và sau). */
export async function getPronunciationEvolution(id: number): Promise<PronunciationEvolutionNode | undefined> {
    const node = await getJson<PronunciationEvolutionNode>(`/api/pronunciations/${id}/evolution`);
    return node ?? undefined;
}

/**
 * Dựng cây diễn biến thực thể từ danh sách biến đổi trực tiếp: mỗi biến đổi
 * kèm các biến đổi dẫn tới thực thể nguồn của nó (đệ quy, chặn vòng lặp).
 */
export async function loadEntityEvolutionBranches(
    evolutions: EntityEvolutionDto[] | undefined,
    ancestors: Set<number> = new Set(),
    depth = 0,
): Promise<EntityEvolutionBranch[]> {
    if (!evolutions || evolutions.length === 0 || depth > 8) {
        return [];
    }
    const branches: EntityEvolutionBranch[] = [];
    for (const evolution of evolutions) {
        if (evolution == null) {
            continue;
        }
        const fromEntityId = evolution.fromEntityId;
        let parents: EntityEvolutionBranch[] = [];
        if (fromEntityId != null && !ancestors.has(fromEntityId)) {
            const detail = await getEntity(String(fromEntityId)).catch(() => undefined);
            if (detail) {
                const nextAncestors = new Set(ancestors);
                nextAncestors.add(fromEntityId);
                parents = await loadEntityEvolutionBranches(detail.evolutions, nextAncestors, depth + 1);
            }
        }
        branches.push({
            fromEntityId,
            description: evolution.description,
            fromEntity: evolution.fromEntity,
            parents,
        });
    }
    return branches;
}

/** Các chữ đã có trong dữ liệu khớp với một xâu cấu tạo (IDS). */
export async function findCompositions(ids: string, limit = 3): Promise<CompositionMatch[]> {
    const query = ids.trim();
    if (!query) {
        return [];
    }
    const results = await getJson<CompositionMatch[]>(
        `/api/compositions?ids=${encodeURIComponent(query)}&limit=${limit}`,
    );
    return (results ?? []).filter((item): item is CompositionMatch => item != null);
}

/** Thông tin (kèm xâu IDS) của các chữ theo mã Unicode, cách nhau bằng dấu phẩy. */
export async function getCharacters(unicodes: string): Promise<CharacterInfo[]> {
    const query = unicodes.trim();
    if (!query) {
        return [];
    }
    const results = await getJson<CharacterInfo[]>(`/api/characters?unicodes=${encodeURIComponent(query)}`);
    return (results ?? []).filter((item): item is CharacterInfo => item != null);
}

/** Danh sách âm đọc (quốc ngữ) có chứa chuỗi đã cho, xâu ngắn trước. */
export async function findPronunciations(contains: string, limit = 20): Promise<string[]> {
    const query = contains.trim();
    if (!query) {
        return [];
    }
    const results = await getJson<string[]>(
        `/api/pronunciations?contains=${encodeURIComponent(query)}&limit=${limit}`,
    );
    return (results ?? []).filter((item): item is string => typeof item === 'string' && item.length > 0);
}
