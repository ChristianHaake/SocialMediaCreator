import { useEffect, useRef } from "react";
import { Coffee, Menu, X } from "lucide-react";
import type { Locale } from "../../domain/types";
import { getTranslation } from "../../i18n";
import { localizedPath } from "../../seo/routes";

export function AppNavigationMenu({ locale, onOpenTeacherInfo }: {
  locale: Locale;
  onOpenTeacherInfo?: () => void;
}) {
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

  function closeMenu() {
    const menu = menuRef.current;
    if (!menu) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }

  return (
    <details className="app-menu" data-app-menu="" ref={menuRef}>
      <summary aria-label={t("app.menu")}>
        <Menu className="app-menu__open" aria-hidden="true" size={22} />
        <X className="app-menu__close" aria-hidden="true" size={22} />

      </summary>
      <nav aria-label={t("app.navigation")} onClick={(event) => {
        if ((event.target as Element).closest("a")) {
          closeMenu();
        }
      }}>
        <a href={localizedPath("/hilfe", locale)}>{t("footer.help")}</a>
        <a href={localizedPath("/ueber", locale)}>{t("footer.about")}</a>
        {onOpenTeacherInfo ? (
          <button type="button" onClick={() => {
            closeMenu();
            onOpenTeacherInfo();
          }}>{t("teacher.title")}</button>
        ) : (
          <a href={localizedPath("/lehrkraefte", locale)}>{t("teacher.title")}</a>
        )}
        <a href="/kontakt">{t("footer.contact")}</a>
        <a href="/unterstuetzung"><Coffee aria-hidden="true" size={18} />{t("footer.support")}</a>
        <div className="app-menu__legal">
          <a href={localizedPath("/nutzungsbedingungen", locale)}>{t("footer.terms")}</a>
          <a href={localizedPath("/datenschutz", locale)}>{t("footer.privacy")}</a>
          <a href={localizedPath("/impressum", locale)}>{t("footer.legal")}</a>
        </div>
        <div className="app-menu__legal">
        <a href="/verifizieren">{t("footer.verify")}</a>
        </div>
      </nav>
    </details>
  );
}
