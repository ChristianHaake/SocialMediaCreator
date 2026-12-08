import { Coffee, Github } from "lucide-react";
import type { Locale } from "../../domain/types";
import { getTranslation, useTranslation } from "../../i18n";
import type { TranslationKey } from "../../i18n/de";
import { localizedPath } from "../../seo/routes";

import { CreatorFooter } from "../../creator/CreatorFooter";

export function AppFooter() {
  const { locale } = useTranslation();
  return <AppFooterContent locale={locale} />;
}

export function AppFooterContent({ locale }: { locale: Locale }) {
  const t = (key: TranslationKey) => getTranslation(locale, key);
  return (
    <CreatorFooter
      locale={locale}
      className="app-footer"
      innerClassName="app-footer__right"
      navigationLabel={t("footer.navigation")}
      identity={
        <span className="app-footer__credit">
          <strong>{t("footer.local")}</strong>
          <a
            className="app-footer__haak3"
            href="https://haak3.de/"
            rel="noopener noreferrer"
            target="_blank"
          >
            {t("footer.haak3")}
          </a>
        </span>
      }
      links={
        <>
          <a href={localizedPath("/hilfe", locale)}>{t("footer.help")}</a>
          <a href="/kontakt">{t("footer.contact")}</a>
          <a href={localizedPath("/ueber", locale)}>{t("footer.about")}</a>
          <a href={localizedPath("/verantwortungsvoll", locale)}>
            {t("footer.responsible")}
          </a>
          <a href={localizedPath("/nutzungsbedingungen", locale)}>
            {t("footer.terms")}
          </a>
          <a href="/verifizieren">{t("footer.verify")}</a>
          <a href={localizedPath("/datenschutz", locale)}>{t("footer.privacy")}</a>
          <a href={localizedPath("/impressum", locale)}>{t("footer.legal")}</a>
        </>
      }
      actions={
        <>
          <a className="app-footer__coffee" href="/unterstuetzung">
            <Coffee aria-hidden="true" size={16} />
            <span>{t("footer.support")}</span>
          </a>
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
        </>
      }
    />
  );
}
