import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://api.nom.ap.vn/trachu';

type RouteContext = { params: Promise<{ path: string[] }> };

/** Chuyển tiếp yêu cầu quản lý từ điển sang backend Spring Boot. */
async function forward(request: Request, context: RouteContext) {
    const { path } = await context.params;
    const url = new URL(request.url);
    const target = `${BACKEND_URL}/api/admin/${(path ?? []).join('/')}${url.search}`;
    const method = request.method;
    // Tải ảnh lên dùng multipart/form-data: phải chuyển tiếp nguyên nội dung nhị phân
    const contentType = request.headers.get('content-type') ?? '';
    const hasBody = method !== 'GET' && method !== 'DELETE';
    const body = hasBody
        ? contentType.includes('application/json')
            ? await request.text()
            : await request.arrayBuffer()
        : undefined;

    try {
        const response = await fetch(target, {
            method,
            headers: body != null ? { 'Content-Type': contentType } : undefined,
            body,
            cache: 'no-store',
        });
        const text = await response.text();
        return new NextResponse(text.length > 0 ? text : null, {
            status: response.status,
            headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json' },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Không gọi được backend';
        return NextResponse.json({ error: message }, { status: 502 });
    }
}

export async function GET(request: Request, context: RouteContext) {
    return forward(request, context);
}

export async function POST(request: Request, context: RouteContext) {
    return forward(request, context);
}

export async function PUT(request: Request, context: RouteContext) {
    return forward(request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
    return forward(request, context);
}
