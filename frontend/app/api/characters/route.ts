import { NextResponse } from 'next/server';
import { getCharacters } from '@/lib/api';

/** Cầu nối cho client: tra xâu IDS của các chữ theo mã Unicode. */
export async function GET(request: Request) {
    const url = new URL(request.url);
    const unicodes = url.searchParams.get('unicodes') ?? '';
    if (!unicodes.trim()) {
        return NextResponse.json([]);
    }

    const characters = await getCharacters(unicodes).catch(() => []);
    return NextResponse.json(characters);
}
