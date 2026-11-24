import { NextResponse } from 'next/server';
import { findCompositions } from '@/lib/api';

/** Cầu nối cho client: tra chữ đã có trong dữ liệu theo xâu cấu tạo (IDS). */
export async function GET(request: Request) {
    const url = new URL(request.url);
    const ids = url.searchParams.get('ids') ?? '';
    const limit = Number(url.searchParams.get('limit') ?? '3');
    if (!ids.trim()) {
        return NextResponse.json([]);
    }

    const matches = await findCompositions(ids, Number.isFinite(limit) ? limit : 3).catch(() => []);
    return NextResponse.json(matches);
}
