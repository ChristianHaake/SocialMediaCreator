import { ArrowLeft, ExternalLink } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useTranslation } from "../../i18n";
import { useEffect, useRef } from "react";
import { localizeInternalHref, localizedPath, resolvePublicPath } from "../../seo/routes";

type ContentPageProps = {
  content: string;
  title: string;
};

export function ContentPage({ content, title }: ContentPageProps) {
  const { locale, t } = useTranslation();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  useEffect(() => {
    document.title = `${title} · SocialMediaCreator`;
    const resolved = resolvePublicPath(window.location.pathname);
    if (resolved) {
      const paragraphs = content.split(/\n\s*\n/).map((part) => part
        .replace(/^#.*$/gm, "")
        .replace(/!?\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[*_`>#]/g, "")
        .replace(/\s+/g, " ")
        .trim());
      const summary = paragraphs.find((part) => part.length > 70 && !/^\d+\.\s/.test(part)) ?? paragraphs.join(" ");
      const description = summary.length > 170
        ? `${summary.slice(0, 167).replace(/\s+\S*$/, "")}…`
        : summary;
      document.querySelector('meta[name="description"]')?.setAttribute("content", description);
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.createElement("link");
      canonical.rel = "canonical";
      canonical.href = `https://smc.haak3.de${resolved.legacy ? localizedPath(resolved.page.legacy, locale) : resolved.variant.path}`;
      if (!canonical.isConnected) document.head.append(canonical);
      document.querySelector('meta[property="og:title"]')?.setAttribute("content", `${title} · SocialMediaCreator`);
      document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
      document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonical.href);
      document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((link) => link.remove());
      const contentLocale = resolved.legacy ? locale : resolved.locale;
      if (resolved.page.indexable.includes(contentLocale)) {
        for (const [otherLocale, variant] of Object.entries(resolved.page.variants)) {
          if (!resolved.page.indexable.includes(otherLocale)) continue;
          const alternate = document.createElement("link");
          alternate.rel = "alternate";
          alternate.hreflang = otherLocale;
          alternate.href = `https://smc.haak3.de${variant.path}`;
          document.head.append(alternate);
        }
      }
      const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
      if (resolved.page.indexable.includes(contentLocale)) robots?.remove();
      else {
        const tag = robots ?? document.createElement("meta");
        tag.name = "robots";
        tag.content = "noindex,follow";
        if (!tag.isConnected) document.head.append(tag);
      }
    }
    return () => {
      document.title = "SocialMediaCreator";
    };
  }, [content, locale, title]);
  return (
    <main className="content-shell">
      <a className="back-link" href="/">
        <ArrowLeft aria-hidden="true" size={18} />
        {t("content.back")}
      </a>
      <article className="markdown-page">
        <h1 id="content-title" tabIndex={-1} ref={heading}>
          {title}
        </h1>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ href, children }) => {
              const external = /^https?:\/\//.test(href ?? "");
              const localizedHref = href ? localizeInternalHref(href, locale) : href;
              return (
                <a
                  href={localizedHref}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  className={
                    href === "https://www.buymeacoffee.com/Haake"
                      ? "support-coffee"
                      : undefined
                  }
                >
                  {children}
                  {external && <ExternalLink aria-hidden="true" size={16} />}
                </a>
              );
            },
          }}
        >
          {content}
        </ReactMarkdown>
      </article>
    </main>
  );
}
