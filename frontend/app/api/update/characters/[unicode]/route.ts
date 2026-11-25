import { NextResponse } from 'next/server';
import { updateCharacter } from '@/lib/api';
import type { CharacterUpdatePayload } from '@/lib/types';

/** Cập nhật xâu IDS / số nét của một chữ (chỉ mở khi backend cho phép). */
export async function PUT(request: Request, { params }: { params: Promise<{ unicode: string }> }) {
    const { unicode } = await params;
    const codepoint = Number(unicode);
    if (!Number.isInteger(codepoint)) {
        return NextResponse.json({ error: 'Mã Unicode không hợp lệ' }, { status: 400 });
    }

    const payload = (await request.json().catch(() => ({}))) as CharacterUpdatePayload;
    try {
        await updateCharacter(codepoint, payload);
        return NextResponse.json({ ok: true });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Không cập nhật được chữ';
        return NextResponse.json({ error: message }, { status: 502 });
    }
}
