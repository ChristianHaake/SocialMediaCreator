import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";

const baseUrl = new URL(
  process.argv[2] ?? process.env.SMC_BASE_URL ?? "https://smc.haak3.de",
);

const failures = [];

function check(condition, message) {
  if (condition) {
    console.log(`PASS  ${message}`);
  } else {
    failures.push(message);
    console.error(`FAIL  ${message}`);
  }
}

function request(pathname, redirects = 0, follow = true) {
  const url = new URL(pathname, baseUrl);
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? httpsRequest : httpRequest;
    const req = client(url, {
      headers: {
        Accept: "text/html",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
      },
    }, (res) => {
      if (follow && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (redirects >= 5) {
          reject(new Error(`Zu viele Weiterleitungen für ${url}`));
        } else {
          resolve(request(new URL(res.headers.location, url), redirects + 1, follow));
        }
        return;
      }

      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve({
        response: {
          status: res.statusCode,
          headers: new Headers(res.headers),
        },
        body: Buffer.concat(chunks).toString("utf8"),
      }));
      res.on("error", reject);
    });
    req.on("error", reject);
    req.end();
  });
}

console.log(`Smoke-Test: ${baseUrl.origin}`);

const root = await request("/");
check(root.response.status === 200, "Startseite liefert HTTP 200");
check(
  root.body.includes("<title>Social-Media-Simulation für den Unterricht | SocialMediaCreator</title>"),
  "Spezifischer Startseitentitel vorhanden",
);
check(!root.body.includes("/cdn-cgi/challenge-platform/"), "Keine Cloudflare-JavaScript-Detection injiziert");

const expectedHeaders = {
  "content-security-policy": "default-src 'self'",
  "cross-origin-opener-policy": "same-origin",
  "permissions-policy": "camera=()",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=31536000",
  "x-frame-options": "DENY",
};

for (const [name, expectedValue] of Object.entries(expectedHeaders)) {
  const actualValue = root.response.headers.get(name) ?? "";
  check(
    actualValue.includes(expectedValue),
    `${name} enthält ${expectedValue}`,
  );
}

check(
  (root.response.headers.get("cache-control") ?? "").includes("no-transform"),
  "HTML verhindert nachträgliche CDN-Script-Injektion",
);

const publicRoutes = [
  "/de/hilfe",
  "/de/ueber",
  "/de/lehrkraefte",
  "/en/educators",
  "/de/unterricht/quellenpruefung",
  "/de/verantwortungsvoll",
  "/de/nutzungsbedingungen",
  "/verifizieren",
  "/de/datenschutz",
  "/de/impressum",
];

for (const pathname of publicRoutes) {
  const page = await request(pathname);
  check(page.response.status === 200, `${pathname} liefert HTTP 200`);
  check((page.response.headers.get("cache-control") ?? "").includes("no-transform"), `${pathname} verhindert CDN-Script-Injektion`);
  check(/<main\b[^>]*\bclass="[^"]*\bcontent-shell\b[^"]*"[^>]*>/.test(page.body), `${pathname} enthält HTML-Hauptinhalt`);
  check(page.body.includes('rel="canonical"'), `${pathname} enthält Canonical`);
}

const oldHelp = await request("/hilfe", 0, false);
check(oldHelp.response.status === 301, "/hilfe leitet dauerhaft weiter");
check(new URL(oldHelp.response.headers.get("location"), baseUrl).pathname === "/de/hilfe", "/hilfe zeigt auf die deutsche Canonical-URL");

const robots = await request("/robots.txt");
check(robots.response.status === 200 && (robots.response.headers.get("content-type") ?? "").includes("text/plain"), "Robots-Datei mit richtigem MIME-Typ");
check(robots.body.includes("https://smc.haak3.de/sitemap.xml"), "Robots-Datei verweist auf die Produktions-Sitemap");
const sitemap = await request("/sitemap.xml");
check(sitemap.response.status === 200 && (sitemap.response.headers.get("content-type") ?? "").includes("application/xml"), "XML-Sitemap mit richtigem MIME-Typ");
check(sitemap.body.includes("https://smc.haak3.de/de/unterricht/quellenpruefung"), "Sitemap enthält Unterrichtsseite");

const unknownRoute = await request("/smoke-test-unbekannt");
check(unknownRoute.response.status === 404, "Unbekannte Route liefert HTTP 404");

const favicon = await fetch(new URL("/favicon.svg", baseUrl));
check(favicon.status === 200, "Favicon ist erreichbar");
check(
  (favicon.headers.get("content-type") ?? "").includes("image/svg+xml"),
  "Favicon hat den korrekten MIME-Typ",
);

const assetPaths = [
  ...root.body.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),
].map((match) => match[1]);

check(assetPaths.length >= 2, "Gebündelte JS- und CSS-Assets wurden gefunden");

for (const assetPath of assetPaths) {
  const asset = await fetch(new URL(assetPath, baseUrl));
  check(asset.status === 200, `${assetPath} ist erreichbar`);
  check(
    (asset.headers.get("cache-control") ?? "").includes("immutable"),
    `${assetPath} wird unveränderlich gecacht`,
  );
}

if (failures.length > 0) {
  console.error(`\n${failures.length} Produktionsprüfung(en) fehlgeschlagen.`);
  process.exitCode = 1;
} else {
  console.log("\nAlle Produktionsprüfungen bestanden.");
}
