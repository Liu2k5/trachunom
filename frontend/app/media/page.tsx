import type { Metadata } from 'next';
import MediaViewer from '@/components/MediaViewer';
import { getLocale } from '@/lib/i18n-server';
import { translate } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getLocale();
    return {
        title: translate(locale, 'media.metaTitle'),
        description: translate(locale, 'site.description'),
    };
}

/** Trang xem ảnh gốc: `/media?image={id}&entity={id}&mark={id}`. */
export default async function MediaPage({
    searchParams,
}: {
    searchParams: Promise<{ image?: string; entity?: string; mark?: string }>;
}) {
    const params = await searchParams;
    return <MediaViewer imageId={params.image} entityId={params.entity} markId={params.mark} />;
}
