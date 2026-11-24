import Link from 'next/link';
import SearchForm from '@/components/SearchForm';

export const metadata = {
    title: 'Tra Chữ Nôm — Trang chủ',
};

export default function HomePage() {
    return (
        <div className="row">
            <div className="col-lg-9">
                <h1>Tra Chữ Nôm</h1>

                <p className="wiki-lead">
                    <strong>Chữ Nôm</strong> là hệ thống chữ viết truyền thống của người Việt, dùng các bộ phận
                    của chữ Hán (hoặc chữ Hán mượn nguyên) để ghi lại tiếng Việt, tồn tại từ khoảng thế kỷ XIII
                    đến đầu thế kỷ XX. Trang này cho phép tra cứu chữ Nôm theo quốc ngữ, theo chữ viết hoặc theo
                    âm đọc, kèm theo ý nghĩa, cách đọc và cấu tạo của chữ.
                </p>

                <div className="my-4">
                    <SearchForm />
                </div>

                <h2>Mục từ</h2>
                <p>Mỗi kết quả tra cứu dẫn tới một trang mục từ gồm:</p>
                <ul>
                    <li>chữ Nôm và cách đọc quốc ngữ;</li>
                    <li>ý nghĩa, từ đồng nghĩa và dị thể;</li>
                    <li>cấu tạo: ký tự bao, các bộ phận và xâu mô tả tự hình (IDS);</li>
                    <li>ví dụ trích từ các nguồn tư liệu.</li>
                </ul>

                <h2>Nguồn dữ liệu</h2>
                <p className="mb-0">
                    Dữ liệu được đóng góp bởi Hội Bảo tồn Di sản Nôm, cùng các tài liệu công khai của Thư viện
                    Quốc gia và các từ điển tiếng Việt.
                </p>
            </div>

            <div className="col-lg-3 d-none d-lg-block">
                <div className="card">
                    <div className="card-header py-2 fw-semibold">Mục lục</div>
                    <div className="list-group list-group-flush small">
                        <Link className="list-group-item list-group-item-action" href="/search?q=trời">
                            Ví dụ: tra “trời”
                        </Link>
                        <Link className="list-group-item list-group-item-action" href="/entity/363">
                            Ví dụ: mục từ “chẳng”
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
