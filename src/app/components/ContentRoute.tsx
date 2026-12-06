import { contentPages, isContentPath } from "../../content";
import { useTranslation } from "../../i18n";
import { ContentPage } from "./ContentPage";
import { SupportPage } from "./SupportPage";
import { resolvePublicPath } from "../../seo/routes";

type ContentRouteProps = {
  pathname: string;
};

export function ContentRoute({ pathname }: ContentRouteProps) {
  const { locale, t } = useTranslation();
  const resolved = resolvePublicPath(pathname);
  const contentPath = resolved?.page.legacy ?? pathname;
  const contentLocale = resolved && !resolved.legacy ? resolved.locale : locale;
  const page = (contentPages[contentLocale] as Record<string, { title: string; content: string }>)[contentPath];

  if (pathname === "/unterstuetzung") {
    return <SupportPage />;
  }

  if (isContentPath(contentPath) && page) {
    return <ContentPage key={pathname} {...page} title={resolved && !resolved.legacy ? resolved.variant.title : page.title} />;
  }

  return (
    <ContentPage content={t("app.notFoundText")} title={t("app.notFound")} />
  );
}
