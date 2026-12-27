import type { Metadata } from 'next';
import Image from 'next/image';
import FavoriteList from '@/components/FavoriteList';
import SearchForm from '@/components/SearchForm';
import { getLocale } from '@/lib/i18n-server';
import { translate } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getLocale();
    return { title: translate(locale, 'home.metaTitle') };
}

export default async function HomePage() {
    const locale = await getLocale();
    const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

    return (
        <div className="row">
            <div className="col-lg-9">
                <section className="project-home-hero" aria-labelledby="home-title">
                    <div className="project-home-logo">
                        <Image
                            src="/logos/tra.svg"
                            alt="Biểu trưng Tra chữ Nôm"
                            width={150}
                            height={210}
                            priority
                        />
                    </div>
                    <div className="project-home-copy">
                        <h1 id="home-title">{t('home.title')}</h1>

                        <p className="wiki-lead">
                            <strong>{t('home.leadStrong')}</strong>
                            {t('home.leadRest')}
                        </p>

                        <div className="my-4">
                            <SearchForm />
                        </div>
                    </div>
                </section>

                <h2>{t('home.entriesTitle')}</h2>
                <p>{t('home.entriesIntro')}</p>
                <ul>
                    <li>{t('home.entry1')}</li>
                    <li>{t('home.entry2')}</li>
                    <li>{t('home.entry3')}</li>
                    <li>{t('home.entry4')}</li>
                </ul>

                <h2>{t('home.sourcesTitle')}</h2>
                <p className="mb-0">{t('home.sourcesText')}</p>
            </div>

            <div className="col-lg-3 d-none d-lg-block">
                <FavoriteList />
            </div>
        </div>
    );
}
