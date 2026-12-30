import { Coffee, Github } from "lucide-react";
import type { Locale } from "../../domain/types";
import { getTranslation, useTranslation } from "../../i18n";
import type { TranslationKey } from "../../i18n/de";

import { CreatorFooter } from "../../creator/CreatorFooter";

export function AppFooter() {
  const { locale } = useTranslation();
  return <AppFooterContent locale={locale} />;
}

export function AppFooterContent({ locale }: { locale: Locale }) {
  const t = (key: TranslationKey) => getTranslation(locale, key);
  return (
    <CreatorFooter
      className="app-footer"
      innerClassName="creator-footer__inner"
      locale={locale}
      navigationLabel={t("footer.navigation")}
      identity={
        <div className="creator-footer__credit">
          <a className="creator-footer__haak3" href="https://haak3.de/"
            rel="noopener noreferrer" target="_blank">haak3</a>
          <span>{t("footer.processing")}</span>
        </div>
      }
      links={
        <a className="creator-footer__support" href="/unterstuetzung">
          <Coffee aria-hidden="true" size={16} />
          <span>{t("footer.support")}</span>
        </a>
      }
      actions={
        <a
          aria-label={t("footer.repository")}
          className="creator-footer__github"
          href="https://github.com/ChristianHaake/SocialMediaCreator"
          rel="noopener noreferrer"
          target="_blank"
        >
          <Github aria-hidden="true" size={20} />
          <span aria-hidden="true" className="repository-tooltip">
            {t("footer.repository")}
          </span>
        </a>
      }
    />
  );
}
