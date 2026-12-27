import type { MetadataRoute } from "next";
import { getAllTopicAtlasItems } from "@/lib/gh2-docs-server";
import { getSiteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();
  const topics = getAllTopicAtlasItems();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/sandbox`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/rosetta`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/docs`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
  ];

  const topicRoutes: MetadataRoute.Sitemap = topics.map((topic) => ({
    url: `${siteUrl}/docs/topic/${topic.slug}`,
    lastModified,
    changeFrequency: "monthly",
    priority: topic.slug.startsWith("x") ? 0.65 : 0.75,
  }));

  return [...staticRoutes, ...topicRoutes];
}
