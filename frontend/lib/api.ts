import type {
    CharacterInfo,
    CompositionMatch,
    EntityDetail,
    EntitySummary,
    StructureNode,
    StructureSummary,
} from '@/lib/types';

/** Địa chỉ backend Spring Boot (đặt trong frontend/.env.local nếu khác). */
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:8080';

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

/** Tra cứu theo quốc ngữ, chữ Nôm hoặc âm đọc. */
export async function searchEntities(query: string): Promise<EntitySummary[]> {
    const trimmed = query.trim();
    if (!trimmed) {
        return [];
    }
    const results = await getJson<EntitySummary[]>(`/api/search?q=${encodeURIComponent(trimmed)}`);
    return (results ?? []).filter((item): item is EntitySummary => item != null);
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
