import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDirection } from '../../hooks/useDirection';
import styles from './Landing.module.css';

const GITHUB = 'https://github.com/kareemxamged/massar-app';
const PORTFOLIO = 'https://kareemamgad.com';

// A full page load on purpose: the app picks its data source while it starts.
const ENTRIES = [
  { letter: { en: 'A', ar: 'أ' }, href: '/demo/student', name: 'student' },
  { letter: { en: 'B', ar: 'ب' }, href: '/demo/teacher', name: 'teacher' },
] as const;

export default function Landing() {
  const { t, i18n } = useTranslation('landing');
  useDirection();
  const language = i18n.language.startsWith('ar') ? 'ar' : 'en';

  useEffect(() => {
    document.title = t('title');
  }, [t]);

  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#main">{t('skip')}</a>

      <header className={styles.top}>
        <p className={styles.brand}>
          <span lang="en">MASSAR</span>
          <span lang="ar">مسار</span>
        </p>
        <nav className={styles.topLinks}>
          <button
            type="button"
            className={styles.textButton}
            lang={language === 'ar' ? 'en' : 'ar'}
            aria-label={t('nav.languageLabel')}
            onClick={() => void i18n.changeLanguage(language === 'ar' ? 'en' : 'ar')}
          >
            {t('nav.language')}
          </button>
          <Link to="/login" className={styles.login}>{t('nav.login')}</Link>
        </nav>
      </header>

      <main id="main">
        <section className={styles.sheet}>
          <dl className={styles.fields}>
            {(['project', 'year', 'lead'] as const).map((field) => (
              <div key={field}>
                <dt>{t(`sheet.${field}`)}</dt>
                <dd>{t(`sheet.${field}Value`)}</dd>
              </div>
            ))}
          </dl>

          <div className={styles.intro}>
            <h1>{t('hero.heading')}</h1>
            <p>{t('hero.text')}</p>
          </div>

          <div className={styles.question} role="group" aria-labelledby="enter">
            <p className={styles.number}>{t('question.number')}</p>
            <h2 id="enter">{t('question.text')}</h2>
            {ENTRIES.map(({ letter, href, name }) => (
              <a key={name} href={href} className={styles.option}>
                <span className={styles.bubble} aria-hidden="true">{letter[language]}</span>
                <span className={styles.optionText}>
                  <strong>{t(`question.${name}`)}</strong>
                  <span>{t(`question.${name}Text`)}</span>
                </span>
              </a>
            ))}
            <p className={styles.note}>{t('question.note')}</p>
          </div>
        </section>

        <section className={styles.see}>
          <h2>{t('see.heading')}</h2>

          <article className={styles.clock}>
            <div>
              <h3>{t('see.clock.heading')}</h3>
              <p>{t('see.clock.text')}</p>
            </div>
            <img src={`/landing/exam-${language}.webp`} alt={t('see.clock.alt')} width={1280} height={800} loading="lazy" />
          </article>

          <article className={styles.bank}>
            <img src={`/landing/bank-${language}.webp`} alt={t('see.bank.alt')} width={1280} height={800} loading="lazy" />
            <div>
              <h3>{t('see.bank.heading')}</h3>
              <p>{t('see.bank.text')}</p>
            </div>
          </article>

          <article className={styles.mirror}>
            <div>
              <h3>{t('see.mirror.heading')}</h3>
              <p>{t('see.mirror.text')}</p>
            </div>
            <div className={styles.pair} role="img" aria-label={t('see.mirror.alt')} dir="ltr">
              <img src="/landing/student-en.webp" alt="" width={1280} height={800} loading="lazy" />
              <img src="/landing/student-ar.webp" alt="" width={1280} height={800} loading="lazy" />
            </div>
          </article>
        </section>

        <section className={styles.admin}>
          <div>
            <h2>{t('admin.heading')}</h2>
            <p>{t('admin.text')}</p>
          </div>
          <video
            key={language}
            controls
            muted
            playsInline
            preload="none"
            poster={`/landing/admin-${language}.webp`}
            aria-label={t('admin.label')}
            width={1280}
            height={800}
          >
            <source src={`/landing/admin-${language}.mp4`} type="video/mp4" />
          </video>
        </section>
      </main>

      <footer className={styles.about}>
        <div>
          <h2>{t('about.heading')}</h2>
          <p>{t('about.text')}</p>
          <p className={styles.sign}>{t('sheet.leadValue')}</p>
        </div>
        <ul>
          <li><a href={GITHUB}>{t('about.code')}</a></li>
          <li><a href={PORTFOLIO}>{t('about.site')}</a></li>
          <li><Link to="/login">{t('about.login')}</Link></li>
        </ul>
      </footer>
    </div>
  );
}
