import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import net from "node:net";
import http from "node:http";
import { resolve } from "node:path";
import { once } from "node:events";
import { JSDOM } from "jsdom";

const root = resolve(import.meta.dirname, "..");
const dist = resolve(root, "dist");
const manifest = JSON.parse(await readFile(resolve(root, "src/seo/routes.json"), "utf8"));
const origin = manifest.origin;
const languageNames = { de: "Deutsch", en: "English", fr: "Français", es: "Español", nl: "Nederlands" };
const languageFlags = { de: "🇩🇪", en: "🇬🇧", fr: "🇫🇷", es: "🇪🇸", nl: "🇳🇱" };
const languageLabels = { de: "Sprache", en: "Language", fr: "Langue", es: "Idioma", nl: "Taal" };
const directoryLabels = { de: "Weitere Apps", en: "More apps", fr: "Autres applications", es: "Más aplicaciones", nl: "Meer apps" };
const supportLabels = { de: "Unterstützen", en: "Support", fr: "Soutenir", es: "Apoyar", nl: "Steunen" };

async function file(path) {
  return readFile(resolve(dist, path.replace(/^\//, "")), "utf8");
}

function assertStaticShell(doc, locale, path, page) {
  const languages = [...doc.querySelectorAll(`header nav[aria-label="${languageLabels[locale]}"] a`)];
  const educators = manifest.pages.find(({ id }) => id === "educators");
  assert.deepEqual(languages.map((link) => [
    link.lang, link.hreflang, link.textContent.trim(), link.getAttribute("aria-label"), link.title,
    link.getAttribute("href"), link.getAttribute("aria-current"),
  ]), Object.entries(languageNames).map(([language, name]) => [
    language, language, languageFlags[language], name, name,
    language === locale ? path : (page?.variants[language] ?? educators.variants[language]).path,
    language === locale ? "page" : null,
  ]), `${path}: language navigation`);

  const menu = doc.querySelector("header details.app-menu");
  const navigation = menu?.querySelector("nav");
  assert(menu?.querySelector("summary")?.getAttribute("aria-label")?.trim(), `${path}: menu trigger label`);
  assert(!menu.hasAttribute("open"), `${path}: menu starts closed`);
  assert(navigation?.getAttribute("aria-label")?.trim(), `${path}: menu navigation label`);

  const footer = doc.querySelector("footer[data-creator-footer]");
  assert(footer, `${path}: footer`);
  const footerNavigation = footer.querySelector("nav");
  assert(footerNavigation?.getAttribute("aria-label")?.trim(), `${path}: footer navigation label`);
  const footerNavActions = [
    "/unterstuetzung", "https://haak3.de/apps-fur-die-schule/",
  ];
  const footerActions = [
    ...footerNavActions,
    "https://github.com/ChristianHaake/SocialMediaCreator",
  ];
  assert.deepEqual([...footerNavigation.querySelectorAll("a[href]")].map((link) =>
    link.getAttribute("href")), footerNavActions, `${path}: footer navigation action order`);
  assert.deepEqual([...footer.querySelectorAll("a[href]")].map((link) =>
    link.getAttribute("href")), ["https://haak3.de/", ...footerActions], `${path}: footer action order`);
  const pagePaths = (ids) => manifest.pages.filter(({ id }) => ids.includes(id))
    .map(({ variants }) => variants[locale].path);
  for (const [region, container, destinations] of [
    ["menu", navigation, [
      ...pagePaths(["help", "educators", "about", "terms", "privacy", "legal"]),
      "/kontakt", "/verifizieren", "/unterstuetzung",
    ]],
    ["footer", footer, ["https://haak3.de/", ...footerActions]],
  ]) {
    const links = [...container.querySelectorAll("a[href]")];
    assert.deepEqual(links.map((link) => link.getAttribute("href")).sort(), destinations.sort(), `${path}: ${region} destinations`);
    for (const link of links) {
      assert((link.getAttribute("aria-label") ?? link.textContent).trim(), `${path}: ${region} link label for ${link.href}`);
    }
  }
  assert.equal(footer.querySelector('a[href="https://haak3.de/"]').textContent.trim(), "haak3", path);
  assert(footer.querySelector(".creator-footer__credit span")?.textContent.trim(), `${path}: processing notice`);
  const label = (link) => (link.getAttribute("aria-label") ?? link.textContent).trim();
  assert.equal(label(footerNavigation.querySelector('a[href="https://haak3.de/apps-fur-die-schule/"]')), directoryLabels[locale], path);
  assert.equal(label(footerNavigation.querySelector('a[href="/unterstuetzung"]')), supportLabels[locale], path);
}

const sitemap = new JSDOM(await file("sitemap.xml"), { contentType: "application/xml" }).window.document;
const listed = new Set([...sitemap.querySelectorAll("loc")].map((node) => node.textContent));
assert.match(await file("robots.txt"), /^User-agent: \*\nAllow: \/\nSitemap: https:\/\/smc\.haak3\.de\/sitemap\.xml\n$/);
assert(listed.has(`${origin}/`));

const expected = new Set([`${origin}/`]);
for (const page of manifest.pages) {
  for (const [locale, variant] of Object.entries(page.variants)) {
    const doc = new JSDOM(await file(`${variant.path}.html`)).window.document;
    const canonical = `${origin}${variant.path}`;
    const indexable = page.indexable.includes(locale);
    assert.equal(doc.documentElement.lang, locale, variant.path);
    assertStaticShell(doc, locale, variant.path, page);
    assert.equal(doc.querySelector('link[rel="canonical"]')?.getAttribute("href"), canonical, variant.path);
    assert(doc.title.includes(variant.title), variant.path);
    assert((doc.querySelector('meta[name="description"]')?.getAttribute("content")?.length ?? 0) > 40, variant.path);
    assert.equal(doc.querySelectorAll("main h1").length, 1, variant.path);
    assert.equal(doc.querySelector('meta[property="og:image"]')?.getAttribute("content"), `${origin}/brand/smc-logo-blue-wide.png`, variant.path);
    assert((doc.querySelector("main")?.textContent?.length ?? 0) > 150, variant.path);
    assert.equal(doc.querySelector('meta[name="robots"]')?.getAttribute("content") ?? null,
      indexable ? null : "noindex,follow", variant.path);
    if (["terms", "privacy", "legal"].includes(page.id) && locale !== "de") {
      const germanPath = page.variants.de.path;
      const notice = doc.querySelector(".markdown-page > blockquote");
      assert(notice?.textContent?.length > 50, `${variant.path}: translation notice`);
      assert.equal(notice.querySelector("a")?.getAttribute("href"), germanPath, variant.path);
    }
    const alternates = [...doc.querySelectorAll('link[rel="alternate"][hreflang]')]
      .map((node) => [node.getAttribute("hreflang"), node.getAttribute("href")]);
    const expectedAlternates = Object.entries(page.variants)
      .filter(([otherLocale]) => page.indexable.includes(otherLocale))
      .map(([otherLocale, otherVariant]) => [otherLocale, `${origin}${otherVariant.path}`]);
    assert.deepEqual(alternates, indexable ? expectedAlternates : [], variant.path);
    if (indexable) expected.add(canonical);
  }
}
assert.deepEqual(listed, expected, "Sitemap must contain exactly the indexable canonical URLs");
const home = new JSDOM(await file("index.html")).window.document;
assertStaticShell(home, "de", "/");
assert.match(home.querySelector("main h1")?.textContent ?? "", /Social-Media-Beiträge.*Unterricht/);
assert.equal(home.querySelector('link[rel="canonical"]')?.getAttribute("href"), `${origin}/`);
assert.equal(JSON.parse(home.querySelector('script[type="application/ld+json"]')?.textContent ?? "{}")["@type"], "WebApplication");
for (const path of ["/kontakt", "/unterstuetzung", "/verifizieren", "/404"]) {
  assertStaticShell(new JSDOM(await file(`${path}.html`)).window.document, "de", path);
}

async function freePort() {
  const server = net.createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  server.close();
  await once(server, "close");
  return port;
}

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const output = [];
const worker = spawn(resolve(root, "node_modules/.bin/wrangler"), [
  "dev", "--local", "--ip", "127.0.0.1", "--port", String(port),
  "--log-level", "error", "--show-interactive-dev-session=false",
], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
worker.stdout.on("data", (chunk) => output.push(String(chunk)));
worker.stderr.on("data", (chunk) => output.push(String(chunk)));

try {
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (worker.exitCode !== null) throw new Error(`Wrangler exited early: ${output.join("")}`);
    try {
      const response = await fetch(`${base}/`, { signal: AbortSignal.timeout(1000) });
      if (response.status === 200) { ready = true; break; }
    } catch { /* Wait for the local server. */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error(`Wrangler did not start: ${output.join("")}`);

  for (const [path, status, type] of [
    ["/", 200, "text/html"],
    ["/de/lehrkraefte", 200, "text/html"],
    ["/en/educators", 200, "text/html"],
    ["/robots.txt", 200, "text/plain"],
    ["/sitemap.xml", 200, "application/xml"],
    ["/does-not-exist", 404, "text/html"],
  ]) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, status, path);
    assert(response.headers.get("content-type")?.startsWith(type), path);
    if (path === "/de/lehrkraefte") {
      assert.match(response.headers.get("cache-control") ?? "", /no-transform/, path);
      assert.match(await response.text(), /<h1[^>]*>Hinweise für Lehrkräfte<\/h1>/);
    }
  }
  const redirect = await fetch(`${base}/hilfe`, { redirect: "manual" });
  assert.equal(redirect.status, 301);
  assert.equal(new URL(redirect.headers.get("location"), base).pathname, "/de/hilfe");
  for (const [host, noindex] of [
    ["smc.haak3.de", false],
    ["codex-smc-seo.stage.smc.haak3.de", true],
    ["stage.smc.haak3.de", true],
    ["stage-socialmediacreator.notionsworker.workers.dev", true],
  ]) {
    const header = await new Promise((resolve, reject) => {
      const request = http.get(`${base}/de/lehrkraefte`, { headers: { Host: host } }, (response) => {
        response.resume();
        resolve(response.headers["x-robots-tag"]);
      });
      request.on("error", reject);
    });
    assert.equal(header === "noindex", noindex, host);
  }
  console.log(`SEO build verified: ${listed.size} canonical URLs, localized HTML, 301, 404, sitemap, robots, and host noindex.`);
} finally {
  worker.kill("SIGTERM");
  if (worker.exitCode === null) await Promise.race([
    once(worker, "exit"),
    new Promise((resolve) => setTimeout(resolve, 5000)),
  ]);
}
