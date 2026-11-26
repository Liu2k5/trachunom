import DictionaryAdmin from '@/components/admin/DictionaryAdmin';
import { getApiConfig } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
    title: 'Quản lý từ điển — Tra Chữ Nôm',
};

export default async function AdminPage() {
    const config = await getApiConfig().catch(() => ({ updateEnabled: false }));

    return (
        <div>
            <h1>Quản lý từ điển</h1>
            <p className="text-secondary">
                Thêm, sửa, xoá ký tự, thực thể, cấu tạo, nguồn, ví dụ… — thay cho bảng quản lý của bản Vaadin cũ.
            </p>

            {config.updateEnabled ? (
                <DictionaryAdmin />
            ) : (
                <div className="alert alert-warning">
                    API cập nhật đang tắt. Bật <code>app.api.update.enabled=true</code> trong cấu hình backend để dùng
                    chức năng này.
                </div>
            )}
        </div>
    );
}
