import { NextResponse } from 'next/server';
import { getStructure, getStructureTree } from '@/lib/api';

/**
 * Cầu nối cho client: trả xâu IDS (dạng chuẩn của chữ) và cây cấu tạo
 * để vẽ lại hình chữ từ các bộ.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const structureId = Number(id);
    if (!Number.isFinite(structureId)) {
        return NextResponse.json({ error: 'Mã cấu tạo không hợp lệ.' }, { status: 400 });
    }

    const structure = await getStructure(structureId).catch(() => undefined);
    if (!structure) {
        return NextResponse.json({ error: 'Không tìm thấy cấu tạo.' }, { status: 404 });
    }

    // Cây chỉ dùng khi chữ chưa có xâu IDS
    const tree = structure.ids ? null : await getStructureTree(structureId).catch(() => undefined);

    return NextResponse.json({
        ids: structure.ids ?? '',
        character: structure.character ?? null,
        operator: structure.operator ?? null,
        tree: tree ?? null,
    });
}
