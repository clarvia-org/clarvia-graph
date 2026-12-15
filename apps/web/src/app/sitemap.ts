import { MetadataRoute } from "next";
import { LANGUAGES, hreflangLanguages } from "@/lib/i18n";
import {
  corridorGuideHreflangAlternates,
  corridorGuidePath,
  publishedCorridorGuides,
} from "@/content/corridor-guides";
import { FEATURED_UPDATE_SLUGS } from "@/content/featured-updates";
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
};

const localizedPages: SitemapPage[] = [
  { path: "", changeFrequency: "weekly", priority: 1.0, translated: true },
  { path: "about", changeFrequency: "monthly", priority: 0.8, translated: true },
  { path: "how-it-works", changeFrequency: "monthly", priority: 0.8, translated: true },
  { path: "guidance", changeFrequency: "weekly", priority: 0.8, translated: true },
  { path: "checklist", changeFrequency: "weekly", priority: 0.7, translated: true },
  { path: "for-institutions", changeFrequency: "monthly", priority: 0.6, translated: true },
  { path: "partners", changeFrequency: "monthly", priority: 0.6, translated: false },
  { path: "updates", changeFrequency: "weekly", priority: 0.8, translated: true },
  { path: "voices/uwe-schneider", changeFrequency: "yearly", priority: 0.6, translated: true },
  { path: "contribute", changeFrequency: "monthly", priority: 0.7, translated: true },
  { path: "membership", changeFrequency: "monthly", priority: 0.7, translated: true },
  { path: "support", changeFrequency: "weekly", priority: 0.7, translated: true },
  { path: "contact", changeFrequency: "monthly", priority: 0.6, translated: true },
  { path: "legal", changeFrequency: "yearly", priority: 0.3, translated: true },
  { path: "privacy", changeFrequency: "yearly", priority: 0.2, translated: true },
  { path: "accessibility", changeFrequency: "yearly", priority: 0.3, translated: true },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const page of localizedPages) {
    for (const lang of LANGUAGES) {
      const localizedPath = page.path ? `/${lang}/${page.path}` : `/${lang}`;
      entries.push({
        url: `${BASE_URL}${localizedPath}`,
        lastModified: now,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        ...(page.translated ? { alternates: { languages: hreflangLanguages(page.path) } } : {}),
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
    for (const lang of LANGUAGES) {
      entries.push({
        url: `${BASE_URL}/${lang}/updates/${slug}`,
        lastModified: now,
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
      url: `${BASE_URL}/ask`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/llms.txt`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/llms-full.txt`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/ai-crawler-policy.txt`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.2,
    },
  );

  return entries;
}
