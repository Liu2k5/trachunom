import type { EntityDetail, EntitySummary, StructureSummary } from '@/lib/types';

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
