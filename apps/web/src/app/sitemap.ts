import { MetadataRoute } from "next";
import {
  GUIDANCE_HUB_LANGUAGES,
  LANGUAGES,
  guidanceHubHreflangLanguages,
  hreflangLanguages,
} from "@/lib/i18n";
import {
  corridorGuideHreflangAlternates,
  corridorGuidePath,
  publishedCorridorGuides,
} from "@/content/corridor-guides";
import { FEATURED_UPDATE_DATES, FEATURED_UPDATE_SLUGS } from "@/content/featured-updates";
import {
  STUDY_1_CANONICAL_URL,
  STUDY_1_PUBLISHED_DATE,
} from "@/content/research/cross-border-integration-study";
import {
  STUDY_2_CANONICAL_URL,
  STUDY_2_PUBLISHED_DATE,
} from "@/content/research/post-death-civil-registration-study";
import {
  STUDY_3_CANONICAL_URL,
  STUDY_3_PUBLISHED_DATE,
} from "@/content/research/advance-directives-incapacity-study";

const BASE_URL = "https://clarvia.org";

type SitemapPage = {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
  translated: boolean;
  lastModified: string;
};

const localizedPages: SitemapPage[] = [
  { path: "", changeFrequency: "weekly", priority: 1.0, translated: true, lastModified: "2026-12-16" },
  { path: "about", changeFrequency: "monthly", priority: 0.8, translated: true, lastModified: "2026-12-24" },
  { path: "how-it-works", changeFrequency: "monthly", priority: 0.8, translated: true, lastModified: "2026-12-05" },
  { path: "guidance", changeFrequency: "weekly", priority: 0.8, translated: true, lastModified: "2026-12-22" },
  { path: "for-institutions", changeFrequency: "monthly", priority: 0.6, translated: true, lastModified: "2026-12-24" },
  { path: "partners", changeFrequency: "monthly", priority: 0.6, translated: true, lastModified: "2026-12-24" },
  { path: "services", changeFrequency: "monthly", priority: 0.6, translated: true, lastModified: "2026-12-24" },
  { path: "updates", changeFrequency: "weekly", priority: 0.8, translated: true, lastModified: "2026-12-05" },
  { path: "voices/uwe-schneider", changeFrequency: "yearly", priority: 0.6, translated: true, lastModified: "2026-11-18" },
  { path: "contribute", changeFrequency: "monthly", priority: 0.7, translated: true, lastModified: "2026-12-05" },
  { path: "membership", changeFrequency: "monthly", priority: 0.7, translated: true, lastModified: "2026-12-16" },
  { path: "support", changeFrequency: "weekly", priority: 0.7, translated: true, lastModified: "2026-12-16" },
  { path: "contact", changeFrequency: "monthly", priority: 0.6, translated: true, lastModified: "2026-12-05" },
  { path: "legal", changeFrequency: "yearly", priority: 0.3, translated: true, lastModified: "2026-12-05" },
  { path: "privacy", changeFrequency: "yearly", priority: 0.2, translated: true, lastModified: "2026-12-24" },
  { path: "accessibility", changeFrequency: "yearly", priority: 0.3, translated: true, lastModified: "2026-12-05" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const page of localizedPages) {
    const pageLocales =
      page.path === "guidance" ? GUIDANCE_HUB_LANGUAGES : LANGUAGES;
    const alternatesLanguages =
      page.path === "guidance"
        ? guidanceHubHreflangLanguages()
        : hreflangLanguages(page.path);
    for (const lang of pageLocales) {
      const localizedPath = page.path ? `/${lang}/${page.path}` : `/${lang}`;
      entries.push({
        url: `${BASE_URL}${localizedPath}`,
        lastModified: new Date(page.lastModified),
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        ...(page.translated ? { alternates: { languages: alternatesLanguages } } : {}),
      });
    }
  }

  for (const corridorGuide of publishedCorridorGuides("en")) {
    const languages = corridorGuideHreflangAlternates(corridorGuide);
    for (const guideLang of corridorGuide.locales) {
      entries.push({
        url: `${BASE_URL}${corridorGuidePath(corridorGuide.slug, guideLang)}`,
        lastModified: new Date(corridorGuide.lastReviewed),
        changeFrequency: "monthly",
        priority: 0.8,
        ...(languages ? { alternates: { languages } } : {}),
      });
    }
  }

  for (const slug of FEATURED_UPDATE_SLUGS) {
    const updatedDate = new Date(FEATURED_UPDATE_DATES[slug]);
    for (const lang of LANGUAGES) {
      entries.push({
        url: `${BASE_URL}/${lang}/updates/${slug}`,
        lastModified: updatedDate,
        changeFrequency: "monthly",
        priority: 0.6,
        alternates: { languages: hreflangLanguages(`updates/${slug}`) },
      });
    }
  }

  entries.push(
    {
      url: `${BASE_URL}/en/research`,
      lastModified: new Date(STUDY_1_PUBLISHED_DATE),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: STUDY_1_CANONICAL_URL,
      lastModified: new Date(STUDY_1_PUBLISHED_DATE),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: STUDY_2_CANONICAL_URL,
      lastModified: new Date(STUDY_2_PUBLISHED_DATE),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: STUDY_3_CANONICAL_URL,
      lastModified: new Date(STUDY_3_PUBLISHED_DATE),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/resources/global-employer-bereavement-caregiver-leave`,
      lastModified: new Date("2026-12-15"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/resources/cross-border-estate-apostille-reference`,
      lastModified: new Date("2026-12-15"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/resources/workplace-bereavement-kit`,
      lastModified: new Date("2026-12-15"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/care`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/care/terms`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/ask`,
      lastModified: new Date("2026-12-22"),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/llms.txt`,
      lastModified: new Date("2026-12-24"),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/llms-full.txt`,
      lastModified: new Date("2026-12-24"),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/ai-crawler-policy.txt`,
      lastModified: new Date("2026-11-18"),
      changeFrequency: "monthly",
      priority: 0.2,
    },
  );

  return entries;
}
