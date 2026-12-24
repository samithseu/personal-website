import type { ProjectItem } from "#shared/types/project";

export interface SeoProps {
  title: string;
  description: string;
  noPrefix?: boolean;
  ogImageUrl?: string;
  pageType?: "WebPage" | "AboutPage" | "CollectionPage" | "ProfilePage";
}

const SITE_CREATED_ISO = "2025-05-12T00:00:00.000Z";
const SITE_MODIFIED_ISO = "2026-12-15T00:00:00.000Z";

/**
 * Resolve normalized canonical site origin without trailing slashes.
 */
export function getSiteUrl(): string {
  const siteConfig = useSiteConfig();
  const raw = siteConfig.url || "https://samith.dev";
  return raw.replace(/\/+$/, "");
}

export function createProjectsSchemaNode(
  projects: ProjectItem[],
  siteUrl: string,
) {
  const personId = `${siteUrl}/#person`;
  return defineItemList({
    "@id": `${siteUrl}/#projects`,
    name: "Selected Web Development Projects",
    numberOfItems: projects.length,
    itemListElement: projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: project.sourceUrl
        ? {
            "@type": "SoftwareSourceCode",
            name: project.title,
            description: project.description || undefined,
            url: project.isExternal ? project.liveUrl : `${siteUrl}/`,
            codeRepository: project.sourceUrl,
            programmingLanguage: project.language || undefined,
            keywords: project.tags,
            author: { "@id": personId },
          }
        : {
            "@type": "WebApplication",
            applicationCategory: "WebApplication",
            name: project.title,
            description: project.description || undefined,
            url: project.isExternal ? project.liveUrl : `${siteUrl}/`,
            keywords: project.tags,
            author: { "@id": personId },
          },
    })),
  });
}

export const useSeo = ({
  title,
  description,
  noPrefix = false,
  ogImageUrl,
  pageType,
}: SeoProps) => {
  const siteUrl = getSiteUrl();
  const inLanguage = "en-US";
  const route = useRoute();
  const canonicalUrl =
    route.path === "/" ? `${siteUrl}/` : `${siteUrl}${route.path}`;

  const fullTitle =
    noPrefix || title.startsWith("Samith Seu")
      ? title
      : `Samith Seu — ${title}`;

  const personId = `${siteUrl}/#person`;
  const websiteId = `${siteUrl}/#website`;
  const webpageId = `${canonicalUrl}#webpage`;
  const breadcrumbId = `${canonicalUrl}#breadcrumb`;
  const isHomePage = route.path === "/";
  const resolvedPageType = pageType || (isHomePage ? "ProfilePage" : "WebPage");

  if (import.meta.server) {
    const graphNodes: Parameters<typeof useSchemaOrg>[0] = [
      defineWebPage({
        "@id": webpageId,
        "@type": resolvedPageType,
        url: canonicalUrl,
        name: fullTitle,
        description,
        author: { "@id": personId },
        inLanguage,
        isPartOf: { "@id": websiteId },
        dateCreated: SITE_CREATED_ISO,
        dateModified: SITE_MODIFIED_ISO,
        primaryImageOfPage: { "@id": `${siteUrl}/#portrait` },
        ...(resolvedPageType === "ProfilePage" ||
        resolvedPageType === "AboutPage"
          ? { mainEntity: { "@id": personId } }
          : {}),
        ...(!isHomePage ? { breadcrumb: { "@id": breadcrumbId } } : {}),
      }),
    ];

    if (!isHomePage) {
      graphNodes.push(
        defineBreadcrumb({
          "@id": breadcrumbId,
          itemListElement: [
            { name: "Home", item: `${siteUrl}/` },
            { name: title, item: canonicalUrl },
          ],
        }),
      );
    }

    useSchemaOrg(graphNodes);
  }

  const resolvedOgImageUrl = ogImageUrl
    ? ogImageUrl.startsWith("http")
      ? ogImageUrl
      : `${siteUrl}${ogImageUrl.startsWith("/") ? "" : "/"}${ogImageUrl}`
    : undefined;

  const ogAlt = `${fullTitle} — ${description}`;

  useHead({
    link: [{ rel: "canonical", href: canonicalUrl }],
    meta: [
      {
        name: "theme-color",
        media: "(prefers-color-scheme: light)",
        content: "#ffffff",
      },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: dark)",
        content: "#161616",
      },
    ],
  });

  useSeoMeta({
    title: fullTitle,
    description,
    author: "Samith Seu",
    ogSiteName: "Samith Seu",
    ogTitle: fullTitle,
    ogDescription: description,
    ogUrl: canonicalUrl,
    ogLocale: "en_US",
    ogType: isHomePage ? "profile" : "website",
    ...(isHomePage
      ? {
          profileFirstName: "Samith",
          profileLastName: "Seu",
          profileUsername: "samithseu",
        }
      : {}),
    twitterCard: "summary_large_image",
    twitterTitle: fullTitle,
    twitterDescription: description,
    twitterSite: "@seumith",
    twitterCreator: "@seumith",
    ...(resolvedOgImageUrl
      ? {
          ogImage: resolvedOgImageUrl,
          ogImageWidth: 1200,
          ogImageHeight: 630,
          ogImageType: "image/png",
          ogImageAlt: ogAlt,
          twitterImage: resolvedOgImageUrl,
          twitterImageAlt: ogAlt,
        }
      : {}),
  });
};
