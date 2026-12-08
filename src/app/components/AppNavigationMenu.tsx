import { useEffect, useRef } from "react";
import { Menu, X } from "lucide-react";
import type { Locale } from "../../domain/types";
import { getTranslation } from "../../i18n";
import { localizedPath } from "../../seo/routes";
import { MoreAppsLink } from "../../creator/CreatorFooter";

export function AppNavigationMenu({ locale }: { locale: Locale }) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(locale, key);

  useEffect(() => {
    function dismiss(event: PointerEvent | KeyboardEvent) {
      const menu = menuRef.current;
      if (!menu?.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        event.preventDefault();
        menu.open = false;
        menu.querySelector("summary")?.focus();
      } else if (event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    }
    function leaveMenu(event: FocusEvent) {
      const menu = menuRef.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener("focusin", leaveMenu);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("focusin", leaveMenu);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, []);

  return (
    <details className="app-menu" data-app-menu="" ref={menuRef}>
      <summary aria-label={t("app.menu")}>
        <Menu className="app-menu__open" aria-hidden="true" size={22} />
        <X className="app-menu__close" aria-hidden="true" size={22} />
        <span>{t("app.menu")}</span>
      </summary>
      <nav aria-label={t("app.navigation")} onClick={(event) => {
        if ((event.target as Element).closest("a")) {
          menuRef.current!.open = false;
          menuRef.current!.querySelector("summary")?.focus();
        }
      }}>
        <a href={localizedPath("/hilfe", locale)}>{t("footer.help")}</a>
        <a href="/kontakt">{t("footer.contact")}</a>
        <a href={localizedPath("/ueber", locale)}>{t("footer.about")}</a>
        <a href={localizedPath("/lehrkraefte", locale)}>{t("app.teacher")}</a>
        <a href={localizedPath("/verantwortungsvoll", locale)}>{t("footer.responsible")}</a>
        <a href="/verifizieren">{t("footer.verify")}</a>
        <a href="/unterstuetzung">{t("footer.support")}</a>
        <MoreAppsLink locale={locale} />
        <div className="app-menu__legal">
          <a href={localizedPath("/nutzungsbedingungen", locale)}>{t("footer.terms")}</a>
          <a href={localizedPath("/datenschutz", locale)}>{t("footer.privacy")}</a>
          <a href={localizedPath("/impressum", locale)}>{t("footer.legal")}</a>
        </div>
      </nav>
    </details>
  );
}
