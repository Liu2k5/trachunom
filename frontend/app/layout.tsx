import type { Metadata } from 'next';
import Link from 'next/link';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';

export const metadata: Metadata = {
    title: 'Tra Chữ Nôm',
    description: 'Tra cứu chữ Nôm: chữ viết, cách đọc, ý nghĩa và cấu tạo.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="vi">
            <body>
                <nav className="navbar navbar-expand bg-white border-bottom">
                    <div className="container">
                        <Link className="navbar-brand fw-semibold" href="/">
                            Tra Chữ Nôm
                        </Link>
                        <ul className="navbar-nav me-auto">
                            <li className="nav-item">
                                <Link className="nav-link" href="/">
                                    Trang chủ
                                </Link>
                            </li>
                            <li className="nav-item">
                                <Link className="nav-link" href="/search">
                                    Tra cứu
                                </Link>
                            </li>
                        </ul>
                    </div>
                </nav>

                <main className="container py-4">{children}</main>

                <footer className="border-top mt-5 py-3">
                    <div className="container small text-secondary">
                        Dữ liệu chữ Nôm do Hội Bảo tồn Di sản Nôm cung cấp và các nguồn tư liệu mở.
                    </div>
                </footer>
            </body>
        </html>
    );
}
