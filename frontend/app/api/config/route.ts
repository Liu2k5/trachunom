import { NextResponse } from 'next/server';
import { getApiConfig } from '@/lib/api';

/** Cho client biết chức năng cập nhật từ điển có đang mở hay không. */
export async function GET() {
    const config = await getApiConfig().catch(() => ({}));
    return NextResponse.json(config);
}
