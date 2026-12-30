export interface HopperVideo {
  id: string;
  title: string;
  embedUrl: string;
  duration: string;
  keywords: string[];
  docSlugs?: string[];
}

export interface MatchedVideo {
  id: string;
  title: string;
  embedUrl: string;
  duration: string;
}

export const HOPPER_VIDEOS: HopperVideo[] = [];

function toMatchedVideo(video: HopperVideo): MatchedVideo {
  return {
    id: video.id,
    title: video.title,
    embedUrl: video.embedUrl,
    duration: video.duration,
  };
}

export function matchHopperVideo(
  query: string,
  matchedDocSlugs: string[]
): MatchedVideo | null {
  if (HOPPER_VIDEOS.length === 0) {
    return null;
  }

  const normalizedSlugs = new Set(
    matchedDocSlugs.map((slug) => slug.trim().toLowerCase()).filter(Boolean)
  );

  let bestSlugMatch: { video: HopperVideo; score: number } | null = null;
  for (const video of HOPPER_VIDEOS) {
    const docSlugs = video.docSlugs ?? [];
    let overlap = 0;
    for (const slug of docSlugs) {
      if (normalizedSlugs.has(slug.trim().toLowerCase())) {
        overlap += 1;
      }
    }
    if (overlap > 0 && (!bestSlugMatch || overlap > bestSlugMatch.score)) {
      bestSlugMatch = { video, score: overlap };
    }
  }

  if (bestSlugMatch) {
    return toMatchedVideo(bestSlugMatch.video);
  }

  const lowerQuery = query.toLowerCase();
  let bestKeywordMatch: { video: HopperVideo; score: number } | null = null;
  for (const video of HOPPER_VIDEOS) {
    let overlap = 0;
    for (const keyword of video.keywords) {
      const normalizedKeyword = keyword.trim().toLowerCase();
      if (normalizedKeyword && lowerQuery.includes(normalizedKeyword)) {
        overlap += 1;
      }
    }
    if (overlap > 0 && (!bestKeywordMatch || overlap > bestKeywordMatch.score)) {
      bestKeywordMatch = { video, score: overlap };
    }
  }

  return bestKeywordMatch ? toMatchedVideo(bestKeywordMatch.video) : null;
}
