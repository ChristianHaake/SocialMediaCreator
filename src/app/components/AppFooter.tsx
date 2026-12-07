import { Coffee, Github } from "lucide-react";
import { useTranslation } from "../../i18n";
import { localizedPath } from "../../seo/routes";

export function AppFooter() {
  const { locale, t } = useTranslation();
  return (
    <footer className="app-footer">
      <span>{t("footer.local")}</span>
      <div className="app-footer__right">
        <nav aria-label={t("footer.navigation")}>
          <a href={localizedPath("/hilfe", locale)}>{t("footer.help")}</a>
          <a href="/kontakt">
            {t("footer.contact")}
          </a>
          <a className="app-footer__optional-link" href={localizedPath("/ueber", locale)}>
            {t("footer.about")}
          </a>
          <a className="app-footer__optional-link" href={localizedPath("/verantwortungsvoll", locale)}>
            {t("footer.responsible")}
          </a>
          <a className="app-footer__optional-link" href={localizedPath("/nutzungsbedingungen", locale)}>
            {t("footer.terms")}
          </a>
          <a href="/verifizieren">{t("footer.verify")}</a>
          <a className="app-footer__narrow-link" href={localizedPath("/datenschutz", locale)}>
            {t("footer.privacy")}
          </a>
          <a href={localizedPath("/impressum", locale)}>{t("footer.legal")}</a>
        </nav>
        <a
          className="app-footer__more-apps"
          href="https://haak3.de/apps-fur-die-schule/"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("footer.moreApps")}
        </a>
        <a
          aria-label={t("footer.coffee")}
          className="app-footer__coffee"
          href="/unterstuetzung"
        >
          <Coffee aria-hidden="true" size={16} />
          <span>{t("footer.coffee")}</span>
        </a>
        <a
          aria-label="GitHub"
          className="app-footer__github"
          href="https://github.com/ChristianHaake/SocialMediaCreator"
          rel="noopener noreferrer"
          target="_blank"
        >
          <Github aria-hidden="true" size={20} />
          <span className="repository-tooltip">GitHub Repository</span>
        </a>
      </div>
    </footer>
  );
}
