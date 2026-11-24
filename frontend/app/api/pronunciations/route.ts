import { NextResponse } from 'next/server';
import { findPronunciations } from '@/lib/api';

/** Cầu nối cho client: gợi ý âm đọc khi ghép cấu tạo. */
export async function GET(request: Request) {
    const url = new URL(request.url);
    const contains = url.searchParams.get('contains') ?? '';
    const limit = Number(url.searchParams.get('limit') ?? '20');

    const results = await findPronunciations(contains, Number.isFinite(limit) ? limit : 20).catch(() => []);
    return NextResponse.json(results);
}
