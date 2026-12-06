import type { Locale } from "../domain/types";
import manifest from "./routes.json";

type Variant = { path: string; title: string; source: string };
type PublicPage = {
  id: string;
  legacy: string;
  indexable: string[];
  variants: Partial<Record<Locale, Variant>>;
};

const pages = manifest.pages as PublicPage[];

export const homeCopy: Record<Locale, { title: string; heading: string; introduction: string }> = {
  de: {
    title: "Social-Media-Simulation für den Unterricht | SocialMediaCreator",
    heading: "Fiktive Social-Media-Beiträge für den Unterricht erstellen",
    introduction: "Foto-Posts, Chats und Mikroblogs simulieren – ohne Konto und ohne Upload deiner Inhalte.",
  },
  en: {
    title: "Social media simulation for the classroom | SocialMediaCreator",
    heading: "Create fictional social media posts for the classroom",
    introduction: "Simulate photo posts, chats and microblogs without an account or uploading your content.",
  },
  fr: {
    title: "Simulation de réseaux sociaux pour la classe | SocialMediaCreator",
    heading: "Créer des publications fictives pour la classe",
    introduction: "Simulez des publications photo, des conversations et des microblogs, sans compte ni envoi de contenu.",
  },
  es: {
    title: "Simulación de redes sociales para el aula | SocialMediaCreator",
    heading: "Crear publicaciones ficticias para el aula",
    introduction: "Simula publicaciones con fotos, conversaciones y microblogs, sin cuenta ni subir contenido.",
  },
  nl: {
    title: "Socialemedia-simulatie voor de klas | SocialMediaCreator",
    heading: "Fictieve berichten voor de klas maken",
    introduction: "Simuleer fotoberichten, chats en microblogs, zonder account of upload van je inhoud.",
  },
};

export function resolvePublicPath(pathname: string) {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  for (const page of pages) {
    for (const [locale, variant] of Object.entries(page.variants) as [Locale, Variant][]) {
      if (variant.path === normalized)
        return { page, locale, variant, legacy: false };
    }
    if (page.legacy === normalized)
      return { page, locale: "de" as Locale, variant: page.variants.de!, legacy: true };
  }
  return null;
}

export function localeFromPath(pathname: string): Locale | null {
  const resolved = resolvePublicPath(pathname);
  return resolved && !resolved.legacy ? resolved.locale : null;
}

export function localizedPath(legacyPath: string, locale: Locale): string {
  const page = pages.find((candidate) => candidate.legacy === legacyPath);
  if (!page) return legacyPath;
  return page.variants[locale]?.path ??
    (page.id.startsWith("lesson-")
      ? pages.find((candidate) => candidate.id === "educators")?.variants[locale]?.path
      : undefined) ?? page.variants.de!.path;
}

export function localizeInternalHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const [beforeHash, hash = ""] = href.split("#", 2);
  const [path, search = ""] = beforeHash.split("?", 2);
  const mapped = localizedPath(path, locale);
  return `${mapped}${search ? `?${search}` : ""}${hash ? `#${hash}` : ""}`;
}
