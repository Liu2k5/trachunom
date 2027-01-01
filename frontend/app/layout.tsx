import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { cookies } from 'next/headers';
import AppToolbar from '@/components/AppToolbar';
import I18nProvider from '@/components/I18nProvider';
import { CONTENT_WIDTH_COOKIE, FONT_SIZE_COOKIE, isContentWidth, isFontSize } from '@/lib/appearance';
import { isTheme, THEME_COOKIE } from '@/lib/theme';
import { getLocale } from '@/lib/i18n-server';
import { translate } from '@/lib/i18n';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getLocale();
    return {
        title: translate(locale, 'site.name'),
        description: translate(locale, 'site.description'),
        icons: {
            icon: '/logos/tra.svg',
        },
    };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const cookieStore = await cookies();
    const cookieTheme = cookieStore.get(THEME_COOKIE)?.value;
    const theme = isTheme(cookieTheme) ? cookieTheme : 'light';
    const cookieFontSize = cookieStore.get(FONT_SIZE_COOKIE)?.value;
    const fontSize = isFontSize(cookieFontSize) ? cookieFontSize : 'normal';
    const cookieContentWidth = cookieStore.get(CONTENT_WIDTH_COOKIE)?.value;
    const contentWidth = isContentWidth(cookieContentWidth) ? cookieContentWidth : 'normal';
    const locale = await getLocale();
    const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);
    const showAdminTab =
        process.env.NODE_ENV === 'development' && process.env.SHOW_ADMIN_TAB === 'true';
    const htmlLanguage = locale === 'zh' ? 'zh-Hant' : locale;

    return (
        <html lang={htmlLanguage} data-bs-theme={theme} data-font-size={fontSize} data-width={contentWidth}>
            <body>
                <I18nProvider locale={locale}>
                    <nav className="navbar navbar-expand bg-body border-bottom sticky-top shadow-sm">
                        <div className="container">
                            <Link className="navbar-brand fw-semibold" href="/">
                                <Image
                                    className="project-logo me-2"
                                    src="/logos/tra.svg"
                                    alt=""
                                    aria-hidden
                                    width={32}
                                    height={32}
                                    priority
                                />
                                {t('site.name')}
                            </Link>
                            <ul className="navbar-nav me-auto">
                                <li className="nav-item">
                                    <Link className="nav-link" href="/search">
                                        {t('nav.search')}
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" href="/search?compose=1">
                                        {t('nav.compose')}
                                    </Link>
                                </li>
                                {showAdminTab && (
                                    <li className="nav-item">
                                        <Link className="nav-link" href="/admin">
                                            {t('nav.admin')}
                                        </Link>
                                    </li>
                                )}
                            </ul>
                            <AppToolbar
                                theme={theme}
                                fontSize={fontSize}
                                contentWidth={contentWidth}
                            />
                        </div>
                    </nav>

                    <main className="container py-4">{children}</main>

                    <footer className="border-top mt-5 py-3">
                        <div className="container small text-secondary d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <span>{t('footer.data')}</span>
                            <nav className="d-flex flex-wrap gap-3" aria-label={t('footer.links')}>
                                <a href="https://nom.ap.vn">{t('footer.nom')}</a>
                                <a href="https://www.patreon.com/c/liulunnotcute" target="_blank" rel="noreferrer">{t('footer.patreon')}</a>
                                <a href="https://github.com/Liu2k5" target="_blank" rel="noreferrer">{t('footer.github')}</a>
                            </nav>
                        </div>
                    </footer>
                </I18nProvider>
            </body>
        </html>
    );
}
