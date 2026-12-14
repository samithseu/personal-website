import { CERTIFICATES } from "#shared/data/certificates";

const SITE_CREATED_ISO = "2025-05-12T00:00:00.000Z";
const SITE_MODIFIED_ISO = "2026-12-15T00:00:00.000Z";

function buildCredentialNodes(siteUrl: string) {
  const btiOrg = {
    "@type": "EducationalOrganization",
    name: "Brachñāsāstra Technology Institute",
    alternateName: "BTI",
    url: "https://www.facebook.com/brachnasastraBTI/",
  };

  const hackerRankOrg = {
    "@type": "Organization",
    name: "HackerRank",
    url: "https://www.hackerrank.com",
  };

  const degree = {
    "@type": "EducationalOccupationalCredential",
    name: "Bachelor of Information Technology",
    credentialCategory: "degree",
    educationalLevel: "Bachelor's Degree",
    recognizedBy: btiOrg,
    dateCreated: "2025",
  };

  const certificates = CERTIFICATES.map((cert) => ({
    "@type": "EducationalOccupationalCredential",
    name: cert.title,
    identifier: cert.id,
    credentialCategory: "certificate",
    dateCreated: cert.issue_date,
    image: `${siteUrl}${cert.url}`,
    recognizedBy: cert.issuer === "HackerRank" ? hackerRankOrg : btiOrg,
  }));

  return [degree, ...certificates];
}

export default defineNuxtPlugin((nuxtApp) => {
  if (nuxtApp.payload.error) {
    return;
  }
  const siteUrl = getSiteUrl();
  const personId = `${siteUrl}/#person`;
  const portraitUrl = `${siteUrl}/about-picture.jpg`;

  useSchemaOrg([
    definePerson({
      "@id": personId,
      "@type": "Person",
      url: `${siteUrl}/`,
      mainEntityOfPage: { "@id": `${siteUrl}/#webpage` },
      name: "Samith Seu",
      givenName: "Samith",
      familyName: "Seu",
      alternateName: "Seu Samith",
      additionalName: ["samithseu", "seusamith", "seumith", "ស៊ឺ សាមីត"],
      jobTitle: "Web Developer",
      hasOccupation: {
        "@type": "Occupation",
        name: "Web Developer",
        occupationLocation: {
          "@type": "Country",
          name: "Cambodia",
        },
        skills:
          "Vue.js, Nuxt, React, TypeScript, Tailwind CSS, Node.js, PostgreSQL",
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
        caption: "Samith Seu — Web Developer",
      },
      nationality: {
        "@type": "Country",
        name: "Cambodia",
      },
      homeLocation: {
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Chbar Mon",
          addressRegion: "Kampong Speu",
          addressCountry: "KH",
        },
      },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Chbar Mon",
        addressRegion: "Kampong Speu",
        addressCountry: "KH",
      },
      alumniOf: [
        {
          "@type": "EducationalOrganization",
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
      hasCredential: buildCredentialNodes(siteUrl),
      knowsAbout: [
        "Vue.js",
        "Nuxt.js",
        "React.js",
        "Astro",
        "TypeScript",
        "JavaScript",
        "Tailwind CSS",
        "Node.js",
        "Laravel",
        "REST API Design",
        "SQL",
        "PostgreSQL",
        "Supabase",
        "Git",
        "Docker",
        "Figma",
        "Frontend Engineering",
        "Web Development",
      ],
      knowsLanguage: [
        {
          "@type": "Language",
          name: "English",
          alternateName: "en",
        },
        {
          "@type": "Language",
          name: "Khmer",
          alternateName: "km",
        },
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
      "@id": `${siteUrl}/#website`,
      "@type": "WebSite",
      name: "Samith Seu",
      alternateName: "samith.dev",
      description:
        "Portfolio of Samith Seu — Web Developer specializing in Vue, Nuxt, React, TypeScript, and Tailwind CSS.",
      url: `${siteUrl}/`,
      inLanguage: "en-US",
      about: { "@id": personId },
      publisher: { "@id": personId },
      author: { "@id": personId },
      datePublished: SITE_CREATED_ISO,
      dateModified: SITE_MODIFIED_ISO,
    }),
  ]);
});
