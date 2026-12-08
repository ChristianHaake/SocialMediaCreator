import type { Locale } from "../../domain/types";
import { creatorCopy } from "../../creator/creator-copy";
import { languageFlags } from "../../i18n/language-flags";

export function AppLanguageMenu({ value, label, onChange }: {
  value: Locale;
  label: string;
  onChange: (locale: Locale) => void;
}) {
  const languages = Object.keys(languageFlags) as Locale[];
  return (
    <label className="language-menu" data-creator-language="">
      <span>{label}</span>
      <select value={value} title={creatorCopy[value].name} onChange={(event) => {
        const selected = languages.find(language => language === event.currentTarget.value);
        if (selected) onChange(selected);
      }}>
        {languages.map(language => (
          <option key={language} value={language} lang={language}
            aria-label={creatorCopy[language].name}>{languageFlags[language]}</option>
        ))}
      </select>
    </label>
  );
}
