import { NextResponse } from 'next/server';
import { updateEntity } from '@/lib/api';
import type { EntityUpdatePayload } from '@/lib/types';

/** Cập nhật mô tả / trạng thái của một thực thể (chỉ mở khi backend cho phép). */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const entityId = Number(id);
    if (!Number.isInteger(entityId)) {
        return NextResponse.json({ error: 'ID thực thể không hợp lệ' }, { status: 400 });
    }

    const payload = (await request.json().catch(() => ({}))) as EntityUpdatePayload;
    try {
        await updateEntity(entityId, payload);
        return NextResponse.json({ ok: true });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Không cập nhật được thực thể';
        return NextResponse.json({ error: message }, { status: 502 });
    }
}
