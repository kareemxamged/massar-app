import { Fragment, useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { demoRole, leaveDemo } from './session';
import styles from './DemoFrame.module.css';

/** The bar above every demo page, and a fresh read of the data after a language switch. */
export default function DemoFrame({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation('landing');
  const queryClient = useQueryClient();
  const language = i18n.language.split('-')[0];

  useEffect(() => {
    document.documentElement.classList.add('has-demo-bar');
    return () => document.documentElement.classList.remove('has-demo-bar');
  }, []);

  useEffect(() => {
    void queryClient.invalidateQueries();
  }, [language, queryClient]);

  return (
    <>
      <div className={styles.bar} role="region" aria-label={t('demo.label')} dir={i18n.dir()}>
        <p className={styles.text}>
          <strong>{t(`demo.role.${demoRole()}`)}</strong>
          <span>{t('demo.note')}</span>
        </p>
        <button type="button" className={styles.exit} onClick={leaveDemo}>
          {t('demo.exit')}
        </button>
      </div>
      <Fragment key={language}>{children}</Fragment>
    </>
  );
}
