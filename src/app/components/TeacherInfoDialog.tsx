import { X } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { useTranslation } from "../../i18n";
import { localizedPath } from "../../seo/routes";

type TeacherInfoDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function TeacherInfoDialog({
  open,
  onClose,
}: TeacherInfoDialogProps) {
  const { locale, t } = useTranslation();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    return () => {
      const previousFocus = previousFocusRef.current;
      window.setTimeout(() => previousFocus?.focus(), 0);
    };
  }, [open]);

  if (!open) return null;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key !== "Tab" || !dialogRef.current) return;

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusable.length === 0) return;

    event.preventDefault();
    const currentIndex = focusable.indexOf(
      document.activeElement as HTMLElement,
    );
    const nextIndex = event.shiftKey
      ? (currentIndex - 1 + focusable.length) % focusable.length
      : (currentIndex + 1) % focusable.length;
    focusable[nextIndex].focus();
  }

  return (
    <div
      aria-labelledby="teacher-dialog-title"
      aria-modal="true"
      className="dialog-backdrop"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      role="dialog"
    >
      <div
        className="info-dialog"
        onClick={(event) => event.stopPropagation()}
        ref={dialogRef}
      >
        <div className="info-dialog__header">
          <div>
            <span className="panel-kicker">{t("teacher.kicker")}</span>
            <h2 id="teacher-dialog-title">{t("teacher.title")}</h2>
          </div>
          <button
            aria-label={t("teacher.close")}
            className="icon-button"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </div>
        <div className="info-dialog__content">
          <ul>
            <li>{t("teacher.item1")}</li>
            <li>{t("teacher.item2")}</li>
            <li>{t("teacher.item3")}</li>
            <li>{t("teacher.item4")}</li>
          </ul>
          <p>
            {t("teacher.note")}
          </p>
          <a className="button button--primary dialog-primary-link" href={localizedPath("/lehrkraefte", locale)}>
            {t("teacher.more")}
          </a>
        </div>
      </div>
    </div>
  );
}
