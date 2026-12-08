import { Coffee, Github } from "lucide-react";
import type { Locale } from "../../domain/types";
import { getTranslation, useTranslation } from "../../i18n";
import type { TranslationKey } from "../../i18n/de";

import { MoreAppsLink } from "../../creator/CreatorFooter";

export function AppFooter() {
  const { locale } = useTranslation();
  return <AppFooterContent locale={locale} />;
}

export function AppFooterContent({ locale }: { locale: Locale }) {
  const t = (key: TranslationKey) => getTranslation(locale, key);
  return (
    <footer className="app-footer" data-creator-footer="">
      <div className="app-footer__right" data-creator-footer-inner="">
        <div className="app-footer__credit">
          <a className="app-footer__haak3" href="https://haak3.de/"
            rel="noopener noreferrer" target="_blank">haak3</a>
          <span>{t("footer.processing")}</span>
        </div>
        <nav aria-label={t("footer.navigation")}>
          <a className="app-footer__coffee" href="/unterstuetzung">
            <Coffee aria-hidden="true" size={16} />
            <span>{t("footer.support")}</span>
          </a>
          <MoreAppsLink locale={locale} />
          <a
            aria-label={t("footer.repository")}
            className="app-footer__github"
            href="https://github.com/ChristianHaake/SocialMediaCreator"
            rel="noopener noreferrer"
            target="_blank"
          >
            <Github aria-hidden="true" size={20} />
            <span aria-hidden="true" className="repository-tooltip">
              {t("footer.repository")}
            </span>
          </a>
        </nav>
      </div>
    </footer>
  );
}
