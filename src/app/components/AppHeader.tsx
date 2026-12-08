import { AppNavigationMenu } from "./AppNavigationMenu";
import { CreatorHeader, CreatorLanguageMenu } from "../../creator/CreatorShell";
import { Check, GraduationCap } from "lucide-react";
import { useTranslation } from "../../i18n";
import type { Locale } from "../../domain/types";

type AppHeaderProps = {
  onOpenTeacherInfo: () => void;
  onLocaleChange: (locale: Locale) => void;
};

export function AppHeader({ onOpenTeacherInfo, onLocaleChange }: AppHeaderProps) {
  const { locale, t } = useTranslation();
  return (
    <CreatorHeader
      className="app-header"
      identity={
        <a className="brand" href="/">
          <picture>
            <source media="(max-width: 640px)" srcSet="/brand/smc-logo-blue-square.png" />
            <img
              alt="SocialMediaCreator"
              className="brand__logo"
              src="/brand/smc-logo-blue-wide.png"
            />
          </picture>
        </a>
      }
      controls={
        <div className="header-meta">
          <span className="privacy-badge">
            <Check aria-hidden="true" size={15} />
            {t("app.local")}
          </span>
          <div className="header-meta__controls">
            <CreatorLanguageMenu
              className="language-menu"
              value={locale}
              languages={["de", "en", "fr", "es", "nl"]}
              onChange={onLocaleChange}
              label={t("app.language")}
            />
            <button
              className="text-button"
              onClick={(event) => {
                event.currentTarget.focus();
                onOpenTeacherInfo();
              }}
              type="button"
            >
              <GraduationCap aria-hidden="true" size={18} />
              {t("app.teacher")}
            </button>
            <AppNavigationMenu locale={locale} />
          </div>
        </div>
      }
    />
  );
}
