import type { Metadata } from 'next';
import MediaViewer from '@/components/MediaViewer';

export const metadata: Metadata = {
    title: 'Ảnh dẫn chứng · Tra Chữ Nôm',
    description: 'Xem ảnh gốc của trang tư liệu và vùng được đánh dấu cho một chữ.',
};

/** Trang xem ảnh gốc: `/media?image={id}&entity={id}`. */
export default async function MediaPage({
    searchParams,
}: {
    searchParams: Promise<{ image?: string; entity?: string }>;
}) {
    const params = await searchParams;
    return <MediaViewer imageId={params.image} entityId={params.entity} />;
}
