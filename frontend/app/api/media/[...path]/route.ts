import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://api.nom.ap.vn/trachu';

type RouteContext = { params: Promise<{ path: string[] }> };

/**
 * Chuyển tiếp yêu cầu ảnh dẫn chứng sang backend Spring Boot
 * (`/api/media/files/...`, `/api/media/images/{id}`). Phải giữ nguyên nội dung
 * nhị phân nên không đọc thành text.
 */
export async function GET(request: Request, context: RouteContext) {
    const { path } = await context.params;
    const url = new URL(request.url);
    const target = `${BACKEND_URL}/api/media/${(path ?? []).join('/')}${url.search}`;
    try {
        const response = await fetch(target, { cache: 'no-store' });
        if (!response.ok) {
            return new NextResponse(null, { status: response.status });
        }
        const body = await response.arrayBuffer();
        const headers = new Headers();
        const contentType = response.headers.get('content-type');
        if (contentType) {
            headers.set('Content-Type', contentType);
        }
        const cacheControl = response.headers.get('cache-control');
        if (cacheControl) {
            headers.set('Cache-Control', cacheControl);
        }
        return new NextResponse(body, { status: 200, headers });
    } catch {
        return new NextResponse(null, { status: 502 });
    }
}
