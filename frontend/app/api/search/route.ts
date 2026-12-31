import { NextResponse } from 'next/server';
import { searchEntities } from '@/lib/api';

/** Cầu nối cho client: tra cứu theo quốc ngữ / chữ Nôm / âm đọc. */
export async function GET(request: Request) {
    const url = new URL(request.url);
    const q = url.searchParams.get('q') ?? '';
    const limit = Number(url.searchParams.get('limit') ?? '50');

    let results: Awaited<ReturnType<typeof searchEntities>>;
    try {
        results = await searchEntities(q);
    } catch (error) {
        console.error('Không thể tải kết quả tìm kiếm từ backend:', error);
        return NextResponse.json(
            { error: 'Không thể kết nối tới máy chủ dữ liệu.' },
            { status: 502 },
        );
    }

    const max = Number.isFinite(limit) ? Math.max(1, Math.min(limit, 200)) : 50;
    return NextResponse.json(results.slice(0, max));
}
