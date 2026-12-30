import { ArrowLeft, AtSign, ExternalLink, Instagram, Linkedin } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "../../i18n";

const profiles = [
  { name: "LinkedIn", href: "https://www.linkedin.com/in/christianhaake/", Icon: Linkedin },
  { name: "Instagram", href: "https://www.instagram.com/_haake/", Icon: Instagram },
  { name: "Threads", href: "https://www.threads.com/@_haake", Icon: AtSign },
] as const;

const feedbackLinks = [
  {
    key: "contact.reportError",
    href: "https://haak3.atlassian.net/jira/software/form/69a50efc-0474-445e-8f01-66eb6b747cc1",
  },
  {
    key: "contact.suggestFeature",
    href: "https://haak3.atlassian.net/jira/software/form/50d4fc51-bff4-4e21-b46e-8fd987b90d24",
  },
] as const;

export function ContactPage() {
  const { t } = useTranslation();
  const title = t("contact.title");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    document.title = `${title} · SocialMediaCreator`;
    return () => {
      document.title = "SocialMediaCreator";
    };
  }, [title]);
  return (
    <main className="content-shell">
      <a className="back-link" href="/">
        <ArrowLeft aria-hidden="true" size={18} />
        {t("content.back")}
      </a>
      <article className="markdown-page contact-page">
        <h1 id="content-title" tabIndex={-1} ref={heading}>{title}</h1>
        <p>{t("contact.description")}</p>
        <h2>{t("contact.emailHeading")}</h2>
        <p>
          {t("contact.emailDescription")}
          <a href="mailto:apps@haak3.de">apps@haak3.de</a>.
        </p>
        <p>{t("contact.localReminder")}</p>
        <h2>{t("contact.feedbackHeading")}</h2>
        <p>{t("contact.feedbackDescription")}</p>
        <div className="contact-page__links">
          {feedbackLinks.map(({ key, href }) => (
            <a key={key} href={href} target="_blank" rel="noopener noreferrer">
              <span>{t(key)}</span>
              <ExternalLink aria-hidden="true" size={16} />
            </a>
          ))}
        </div>
        <h2>{t("contact.socialHeading")}</h2>
        <ul className="contact-page__profiles">
          {profiles.map(({ name, href, Icon }) => (
            <li key={name}>
              <a href={href} target="_blank" rel="noopener noreferrer">
                <Icon aria-hidden="true" size={20} />
                <span>{name}</span>
              </a>
            </li>
          ))}
        </ul>
      </article>
    </main>
  );
}
