import datenschutz from "./datenschutz.md?raw";
import hilfe from "./hilfe.md?raw";
import impressum from "./impressum.md?raw";
import ueber from "./ueber.md?raw";
import lehrkraefte from "./lehrkraefte.md?raw";
import verantwortungsvoll from "./verantwortungsvoll.md?raw";
import nutzungsbedingungen from "./nutzungsbedingungen.md?raw";
import privacyEn from "./en/privacy.md?raw";
import helpEn from "./en/help.md?raw";
import legalEn from "./en/legal.md?raw";
import aboutEn from "./en/about.md?raw";
import educatorsEn from "./en/educators.md?raw";
import responsibleEn from "./en/responsible-use.md?raw";
import termsEn from "./en/terms.md?raw";
import frPages from "./fr/index";
import esPages from "./es/index";
import nlPages from "./nl/index";
import lessonSources from "./unterricht/quellenpruefung.md?raw";
import lessonCyberbullying from "./unterricht/cybermobbing.md?raw";
import lessonPrivacy from "./unterricht/privatsphaere.md?raw";
import lessonChat from "./unterricht/konflikte-im-chat.md?raw";
import lessonPlatforms from "./unterricht/plattformmechaniken.md?raw";

const withoutFirstHeading = (markdown: string) => markdown.replace(/^# .+\n\s*/, "");

export const contentPages = {
  de: {
    "/hilfe": { title: "Hilfe", content: hilfe },
    "/ueber": { title: "Über das Projekt", content: ueber },
    "/lehrkraefte": {
      title: "Hinweise für Lehrkräfte",
      content: lehrkraefte,
    },
    "/verantwortungsvoll": {
      title: "Verantwortungsvoller Einsatz",
      content: verantwortungsvoll,
    },
    "/nutzungsbedingungen": {
      title: "AGB",
      content: nutzungsbedingungen,
    },
    "/datenschutz": { title: "Datenschutz", content: datenschutz },
    "/impressum": { title: "Impressum", content: impressum },
    "/unterricht/quellenpruefung": { title: "Quellen in sozialen Medien prüfen", content: withoutFirstHeading(lessonSources) },
    "/unterricht/cybermobbing": { title: "Cybermobbing erkennen und handeln", content: withoutFirstHeading(lessonCyberbullying) },
    "/unterricht/privatsphaere": { title: "Privatsphäre in Foto-Posts verstehen", content: withoutFirstHeading(lessonPrivacy) },
    "/unterricht/konflikte-im-chat": { title: "Konflikte im Chat untersuchen", content: withoutFirstHeading(lessonChat) },
    "/unterricht/plattformmechaniken": { title: "Plattformmechaniken verstehen", content: withoutFirstHeading(lessonPlatforms) },
  },
  en: {
    "/hilfe": { title: "Help", content: helpEn },
    "/ueber": { title: "About the project", content: aboutEn },
    "/lehrkraefte": {
      title: "Information for educators",
      content: educatorsEn,
    },
    "/verantwortungsvoll": {
      title: "Responsible use",
      content: responsibleEn,
    },
    "/nutzungsbedingungen": { title: "Terms of use", content: termsEn },
    "/datenschutz": { title: "Privacy", content: privacyEn },
    "/impressum": { title: "Legal notice", content: legalEn },
  },
  fr: frPages,
  es: esPages,
  nl: nlPages,
} as const;

export type ContentPath = keyof typeof contentPages.de;

export function isContentPath(pathname: string): pathname is ContentPath {
  return pathname in contentPages.de;
}
