import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createServer } from "vite";

const root = resolve(import.meta.dirname, "..");
const dist = resolve(root, "dist");
const vite = await createServer({
  root,
  configFile: false,
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null, ws: false },
});
const [
  { getTranslation },
  { creatorCopy },
  { languageFlags },
  { CreatorHeader },
  { AppFooterContent },
  { AppNavigationMenu },
  { localizedPath },
] = await Promise.all([
  vite.ssrLoadModule("/src/i18n/index.tsx"),
  vite.ssrLoadModule("/src/creator/creator-copy.ts"),
  vite.ssrLoadModule("/src/i18n/language-flags.ts"),
  vite.ssrLoadModule("/src/creator/CreatorShell.tsx"),
  vite.ssrLoadModule("/src/app/components/AppFooter.tsx"),
  vite.ssrLoadModule("/src/app/components/AppNavigationMenu.tsx"),
  vite.ssrLoadModule("/src/seo/routes.ts"),
]).finally(() => vite.close());

const manifest = JSON.parse(await readFile(resolve(root, "src/seo/routes.json"), "utf8"));
const template = await readFile(resolve(dist, "index.html"), "utf8");
const locales = Object.keys(creatorCopy);
const site = manifest.origin;
const pages = manifest.pages;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function localizeHref(href, locale) {
  if (!href?.startsWith("/") || href.startsWith("//")) return href;
  const [beforeHash, hash = ""] = href.split("#", 2);
  const [path, search = ""] = beforeHash.split("?", 2);
  const page = pages.find((candidate) => candidate.legacy === path);
  const target = page?.variants[locale]?.path ?? path;
  return `${target}${search ? `?${search}` : ""}${hash ? `#${hash}` : ""}`;
}

function plainText(markdown) {
  return markdown
    .replace(/^#.*$/gm, "")
    .replace(/!?\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function description(markdown) {
  const paragraphs = markdown.split(/\n\s*\n/);
  const first = paragraphs.map(plainText).find((text) => text.length > 70 && !/^\d+\.\s/.test(text)) ?? plainText(markdown);
  return first.length > 170 ? `${first.slice(0, 167).replace(/\s+\S*$/, "")}…` : first;
}

function pageTitle(title) {
  return title.includes("SocialMediaCreator") ? title : `${title} · SocialMediaCreator`;
}

function renderMarkdown(markdown, locale) {
  const body = markdown.replace(/^# .+\n\s*/, "");
  return renderToStaticMarkup(React.createElement(ReactMarkdown, {
    remarkPlugins: [remarkGfm],
    components: {
      a: ({ href, children }) => React.createElement("a", {
        href: localizeHref(href, locale),
        rel: /^https?:\/\//.test(href ?? "") ? "noopener noreferrer" : undefined,
      }, children),
    },
  }, body));
}

function staticShell(content, locale, path, title, page) {
  const t = (key) => getTranslation(locale, key);
  const h = React.createElement;
  const languageLinks = locales.map((language) => {
    // The editor and utility routes have a single static document. Educator
    // guides also provide an entry into locales without a lesson translation.
    const href = language === locale ? path : localizedPath(page?.legacy ?? "/lehrkraefte", language);
    return h("a", {
      key: language,
      className: "text-button",
      href,
      "aria-label": creatorCopy[language].name,
      title: creatorCopy[language].name,
      lang: language,
      hrefLang: language,
      "aria-current": language === locale ? "page" : undefined,
    }, languageFlags[language]);
  });
  const header = renderToStaticMarkup(h(CreatorHeader, {
    className: "app-header",
    identity: h("a", { className: "brand", href: "/" },
      h("picture", null,
        h("source", { media: "(max-width: 640px)", srcSet: "/brand/smc-logo-blue-square.png" }),
        h("img", { alt: "SocialMediaCreator", className: "brand__logo", src: "/brand/smc-logo-blue-wide.png" }))),
    controls: h(React.Fragment, null,
      h("nav", { "aria-label": t("app.language") }, languageLinks),
      h(AppNavigationMenu, { locale })),
  }));
  const skipLink = renderToStaticMarkup(h("a", { className: "skip-link", href: "#main-content" }, t("app.skip")));
  const backLink = page
    ? renderToStaticMarkup(h("a", { className: "back-link", href: "/" }, t("content.back")))
    : "";
  const footer = renderToStaticMarkup(h(AppFooterContent, { locale }));
  return `<div class="seo-static">${skipLink}${header}<main class="content-shell" id="main-content" tabindex="-1">${backLink}<article class="markdown-page"><h1 id="content-title">${escapeHtml(title)}</h1>${content}</article></main>${footer}</div>`;
}

function htmlFor({ locale, path, title, heading = title, summary, content, page, indexable = true }) {
  const canonical = `${site}${path}`;
  const alternates = page && indexable
    ? Object.entries(page.variants)
      .filter(([otherLocale]) => page.indexable.includes(otherLocale))
      .map(([otherLocale, variant]) => `<link rel="alternate" hreflang="${otherLocale}" href="${site}${escapeHtml(variant.path)}">`)
      .join("\n    ")
    : "";
  const tags = [
    `<link rel="canonical" href="${escapeHtml(canonical)}">`,
    alternates,
    indexable ? "" : '<meta name="robots" content="noindex,follow">',
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escapeHtml(pageTitle(title))}">`,
    `<meta property="og:description" content="${escapeHtml(summary)}">`,
    `<meta property="og:url" content="${escapeHtml(canonical)}">`,
    `<meta property="og:image" content="${site}/brand/smc-logo-blue-wide.png">`,
    `<meta property="og:image:alt" content="SocialMediaCreator">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    path === "/" ? `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "SocialMediaCreator",
      description: summary,
      url: site,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web browser",
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    })}</script>` : "",
  ].filter(Boolean).join("\n    ");
  return template
    .replace(/<html lang="[^"]+">/, `<html lang="${locale}">`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/s,
      `<meta name="description" content="${escapeHtml(summary)}" />`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(pageTitle(title))}</title>`)
    .replace("</head>", `\n    ${tags}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${staticShell(content, locale, path, heading, page)}</div>`);
}

async function writeAsset(path, content) {
  const destination = resolve(dist, path.replace(/^\//, ""));
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, content);
}

const published = ["/"];
const redirects = ["# Previous public routes keep working and point to German canonical pages."];
for (const page of pages) {
  const german = page.variants.de;
  if (german) redirects.push(`${page.legacy} ${german.path} 301`);
  for (const [locale, variant] of Object.entries(page.variants)) {
    if (!locales.includes(locale)) throw new Error(`Unknown locale ${locale} in ${page.id}`);
    const markdown = await readFile(resolve(root, "src/content", variant.source), "utf8");
    const indexable = page.indexable.includes(locale);
    const output = htmlFor({
      locale,
      path: variant.path,
      title: variant.title,
      summary: description(markdown),
      content: renderMarkdown(markdown, locale),
      page,
      indexable,
    });
    await writeAsset(`${variant.path}.html`, output);
    if (indexable) published.push(variant.path);
  }
}

const homeTitle = "Social-Media-Simulation für den Unterricht | SocialMediaCreator";
const homeDescription = "Erstelle fiktive Social-Media-Beiträge, Chats und Mikroblogs für den Unterricht. Kostenlos, ohne Konto und ohne Upload deiner Inhalte.";
const homeContent = "<p>Gestalte fiktive Foto-Posts, Messenger-Chats und Mikroblogs. Nutze sie für Quellenkritik, Medienanalyse und Gespräche über digitale Kommunikation.</p><p>Texte und Bilder bleiben auf deinem Gerät. Ergebnisse lassen sich als Bild oder PDF exportieren.</p><p><a href=\"/de/lehrkraefte\">Unterrichtsideen für Lehrkräfte</a></p><p>Für den interaktiven Editor ist JavaScript erforderlich.</p>";
await writeAsset("index.html", htmlFor({ locale: "de", path: "/", title: homeTitle, heading: "Fiktive Social-Media-Beiträge für den Unterricht erstellen", summary: homeDescription, content: homeContent, indexable: true }));

for (const [path, title, summary] of [
  ["/kontakt", "Kontakt", "Kontakt zum SocialMediaCreator-Projekt und Wege für Rückmeldungen."],
  ["/unterstuetzung", "SocialMediaCreator unterstützen", "Informationen zur freiwilligen Unterstützung der kostenlosen Anwendung."],
  ["/verifizieren", "Bild verifizieren", "Prüfe lokal den Herkunftsmarker eines SocialMediaCreator-Exports."],
]) {
  await writeAsset(`${path}.html`, htmlFor({
    locale: "de", path, title, summary,
    content: `<p>${escapeHtml(summary)}</p><p><a href="/">Zurück zur Anwendung</a></p>`,
    indexable: false,
  }));
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${published.map((path) => `  <url><loc>${site}${escapeHtml(path)}</loc></url>`).join("\n")}\n</urlset>\n`;
await writeAsset("sitemap.xml", sitemap);
await writeAsset("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
await writeAsset("_redirects", `${redirects.join("\n")}\n`);
await writeAsset("404.html", htmlFor({
  locale: "de", path: "/404", title: "Seite nicht gefunden", summary: "Diese Seite gibt es nicht.",
  content: '<p>Diese Adresse ist nicht verfügbar.</p><p><a href="/">Zur Startseite</a></p>', indexable: false,
}));
console.log(`Generated ${published.length} indexable URLs and ${pages.length} legacy redirects.`);
