import { CERTIFICATES } from "#shared/data/certificates";
import type { ProjectItem } from "#shared/types/project";

const TITLE = "Samith Seu — Web Developer";
const DESCRIPTION =
  "Web Developer specializing in crafting responsive, performant, and user-friendly web interfaces.";
const SITE_CREATED_ISO = "2025-05-12T00:00:00.000Z";
const SITE_MODIFIED_ISO = new Date().toISOString();

export function useSeo(projects: readonly ProjectItem[]): void {
  const siteUrl = (useSiteConfig().url || "https://samith.dev").replace(/\/+$/, "");
  const canonicalUrl = `${siteUrl}/`;
  const ogImage = `${siteUrl}/og-image.png`;
  const ogAlt = `${TITLE} — ${DESCRIPTION}`;

  useHead({
    link: [{ rel: "canonical", href: canonicalUrl }],
    meta: [
      { name: "theme-color", media: "(prefers-color-scheme: light)", content: "#ffffff" },
      { name: "theme-color", media: "(prefers-color-scheme: dark)", content: "#161616" },
    ],
  });

  useSeoMeta({
    charset: "utf-8",
    title: TITLE,
    description: DESCRIPTION,
    author: "Samith Seu",
    ogSiteName: "Samith Seu",
    ogTitle: TITLE,
    ogDescription: DESCRIPTION,
    ogUrl: canonicalUrl,
    ogLocale: "en_US",
    ogType: "profile",
    profileFirstName: "Samith",
    profileLastName: "Seu",
    profileUsername: "samithseu",
    twitterCard: "summary_large_image",
    twitterTitle: TITLE,
    twitterDescription: DESCRIPTION,
    twitterSite: "@seumith",
    twitterCreator: "@seumith",
    ogImage,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageType: "image/png",
    ogImageAlt: ogAlt,
    twitterImage: ogImage,
    twitterImageAlt: ogAlt,
  });

  if (!import.meta.server) return;

  const personId = `${siteUrl}/#person`;
  const websiteId = `${siteUrl}/#website`;
  const webpageId = `${canonicalUrl}#webpage`;
  const btiId = `${siteUrl}/#bti`;
  const portraitUrl = `${siteUrl}/about-picture.jpg`;
  const postalAddress = {
    "@type": "PostalAddress",
    addressLocality: "Chbar Mon",
    addressRegion: "Kampong Speu",
    addressCountry: "KH",
  };
  const hackerRankOrg = {
    "@type": "Organization",
    name: "HackerRank",
    url: "https://www.hackerrank.com",
  };

  const nodes: Parameters<typeof useSchemaOrg>[0] = [
    defineWebPage({
      "@id": webpageId,
      "@type": "ProfilePage",
      url: canonicalUrl,
      name: TITLE,
      description: DESCRIPTION,
      author: { "@id": personId },
      mainEntity: { "@id": personId },
      inLanguage: "en-US",
      isPartOf: { "@id": websiteId },
      dateCreated: SITE_CREATED_ISO,
      dateModified: SITE_MODIFIED_ISO,
      primaryImageOfPage: { "@id": `${siteUrl}/#portrait` },
    }),
    definePerson({
      "@id": personId,
      "@type": "Person",
      url: canonicalUrl,
      mainEntityOfPage: { "@id": webpageId },
      name: "Samith Seu",
      givenName: "Samith",
      familyName: "Seu",
      alternateName: "Seu Samith",
      additionalName: ["samithseu", "seusamith", "seumith", "ស៊ឺ សាមីត"],
      jobTitle: "Web Developer",
      hasOccupation: {
        "@type": "Occupation",
        name: "Web Developer",
        occupationLocation: { "@type": "Country", name: "Cambodia" },
        skills: "Vue.js, Nuxt, React, TypeScript, Tailwind CSS, Node.js, PostgreSQL",
      },
      description:
        "Web Developer specializing in crafting responsive, performant, and user-friendly web interfaces and applications using modern technologies including Vue, Nuxt, React, TypeScript, and Tailwind CSS.",
      image: {
        "@type": "ImageObject",
        "@id": `${siteUrl}/#portrait`,
        url: portraitUrl,
        contentUrl: portraitUrl,
        width: 700,
        height: 700,
        caption: TITLE,
      },
      nationality: { "@type": "Country", name: "Cambodia" },
      homeLocation: { "@type": "Place", address: postalAddress },
      address: postalAddress,
      alumniOf: [
        {
          "@type": "EducationalOrganization",
          "@id": btiId,
          name: "Brachñāsāstra Technology Institute",
          alternateName: "BTI",
          url: "https://www.facebook.com/brachnasastraBTI/",
        },
        {
          "@type": "EducationalOrganization",
          name: "Kampong Speu High School",
          location: {
            "@type": "Place",
            name: "Kampong Speu High School",
            hasMap: "https://maps.app.goo.gl/v2CP1f6JuUVK6pUm8",
          },
        },
      ],
      hasCredential: [
        {
          "@type": "EducationalOccupationalCredential",
          name: "Bachelor of Information Technology",
          credentialCategory: "degree",
          educationalLevel: "Bachelor's Degree",
          recognizedBy: { "@id": btiId },
          dateCreated: "2025",
        },
        ...CERTIFICATES.map((cert) => ({
          "@type": "EducationalOccupationalCredential",
          name: cert.title,
          identifier: cert.id,
          credentialCategory: "certificate",
          dateCreated: cert.issue_date,
          image: `${siteUrl}${cert.url}`,
          recognizedBy: cert.issuer === "HackerRank" ? hackerRankOrg : { "@id": btiId },
        })),
      ],
      knowsAbout: [
        "Vue.js", "Nuxt.js", "React.js", "Astro", "TypeScript", "JavaScript",
        "HTML5", "CSS3", "Tailwind CSS", "Node.js", "Laravel", "REST API Design",
        "SQL", "PostgreSQL", "Supabase", "Git", "GitHub", "Docker", "Vercel",
        "Cloudflare", "Figma", "Frontend Engineering", "Web Development",
      ],
      knowsLanguage: [
        { "@type": "Language", name: "English", alternateName: "en" },
        { "@type": "Language", name: "Khmer", alternateName: "km" },
      ],
      sameAs: [
        "https://github.com/samithseu",
        "https://linkedin.com/in/samithseu/",
        "https://x.com/seumith",
        "https://t.me/samithseu",
        "https://resume.samith.dev",
      ],
    }),
    defineWebSite({
      "@id": websiteId,
      "@type": "WebSite",
      name: "Samith Seu",
      alternateName: "samith.dev",
      description:
        "Portfolio of Samith Seu — Web Developer specializing in Vue, Nuxt, React, TypeScript, and Tailwind CSS.",
      url: canonicalUrl,
      inLanguage: "en-US",
      about: { "@id": personId },
      publisher: { "@id": personId },
      author: { "@id": personId },
      datePublished: SITE_CREATED_ISO,
      dateModified: SITE_MODIFIED_ISO,
    }),
  ];

  if (projects.length > 0) {
    nodes.push(
      defineItemList({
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
                url: project.isExternal ? project.liveUrl : canonicalUrl,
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
                url: project.isExternal ? project.liveUrl : canonicalUrl,
                keywords: project.tags,
                author: { "@id": personId },
              },
        })),
      }),
    );
  }

  useSchemaOrg(nodes);
}
