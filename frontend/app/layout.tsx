import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import AppToolbar from '@/components/AppToolbar';
import { CONTENT_WIDTH_COOKIE, FONT_SIZE_COOKIE, isContentWidth, isFontSize } from '@/lib/appearance';
import { isTheme, THEME_COOKIE } from '@/lib/theme';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';

export const metadata: Metadata = {
    title: 'Tra Chữ Nôm',
    description: 'Tra cứu chữ Nôm: chữ viết, cách đọc, ý nghĩa và cấu tạo.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const cookieStore = await cookies();
    const cookieTheme = cookieStore.get(THEME_COOKIE)?.value;
    const theme = isTheme(cookieTheme) ? cookieTheme : 'light';
    const cookieFontSize = cookieStore.get(FONT_SIZE_COOKIE)?.value;
    const fontSize = isFontSize(cookieFontSize) ? cookieFontSize : 'normal';
    const cookieContentWidth = cookieStore.get(CONTENT_WIDTH_COOKIE)?.value;
    const contentWidth = isContentWidth(cookieContentWidth) ? cookieContentWidth : 'normal';

    return (
        <html lang="vi" data-bs-theme={theme} data-font-size={fontSize} data-width={contentWidth}>
            <body>
                <nav className="navbar navbar-expand bg-body border-bottom sticky-top shadow-sm">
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
                            <li className="nav-item">
                                <Link className="nav-link" href="/search?compose=1">
                                    Ghép chữ
                                </Link>
                            </li>
                            <li className="nav-item">
                                <Link className="nav-link" href="/admin">
                                    Quản lý
                                </Link>
                            </li>
                        </ul>
                        <AppToolbar theme={theme} fontSize={fontSize} contentWidth={contentWidth} />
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
