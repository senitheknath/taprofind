import type { NewsArticle, NewsLanguage } from '@/domain/news';
import {
  decodeHtmlEntities,
  inferCategoryKey,
  stableArticleId,
  stripHtmlMarkup,
} from './newsRssParser';
import {
  resolveRelativeNewsUrl,
  validateNewsArticleUrl,
  validateNewsImageUrl,
} from './newsUrl';

/**
 * Extracts official article thumbnails and preview cards from News.lk Joomla SP Page Builder
 * homepage markup (`sppb-addon-article`) without using browser-only DOMParser APIs.
 * Used to enrich RSS items with official thumbnails (without fetching individual article pages)
 * and as a permitted metadata fallback when RSS items omit images.
 */
export function extractNewsHtmlMetadata(
  html: string,
  language: NewsLanguage,
  baseUrl: string,
): { thumbnailsByUrl: Map<string, string>; articles: NewsArticle[] } {
  const thumbnailsByUrl = new Map<string, string>();
  const articles: NewsArticle[] = [];

  if (!html || typeof html !== 'string') {
    return { thumbnailsByUrl, articles };
  }

  const cardPattern = /<div\b[^>]*class=["'][^"']*sppb-addon-article[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
  let match = cardPattern.exec(html);

  while (match && articles.length < 60) {
    const block = match[1] ?? '';

    const linkMatch = /<h[234][^>]*>\s*<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i.exec(block);
    const rawHref = linkMatch?.[1];
    const rawTitle = linkMatch?.[2];

    const resolvedUrl = rawHref ? resolveRelativeNewsUrl(decodeHtmlEntities(rawHref), baseUrl) : null;
    const articleUrl = resolvedUrl ? validateNewsArticleUrl(resolvedUrl) : null;
    const title = rawTitle ? stripHtmlMarkup(rawTitle).slice(0, 300) : '';

    const imgMatch = /<img\b[^>]*\bsrc=["']([^"']+)["']/i.exec(block);
    const imageUrl = imgMatch?.[1] ? validateNewsImageUrl(imgMatch[1], baseUrl) : null;

    if (articleUrl && imageUrl) {
      thumbnailsByUrl.set(articleUrl.toLowerCase().replace(/\/+$/, ''), imageUrl);
    }

    if (articleUrl && title) {
      const catMatch = /class=["'][^"']*sppb-meta-category[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(block);
      const category = catMatch?.[1] ? stripHtmlMarkup(catMatch[1]).slice(0, 120) : '';
      const categoryKey = inferCategoryKey(articleUrl, category, 'general');

      const introMatch = /class=["'][^"']*sppb-article-introtext[^"']*["'][^>]*>([\s\S]*?)<\/div>/i.exec(block);
      const introText = introMatch?.[1] ? stripHtmlMarkup(introMatch[1]) : '';
      const description = introText
        ? introText.length > 220
          ? `${introText.slice(0, 219).trimEnd()}…`
          : introText
        : null;

      articles.push({
        id: stableArticleId(language, articleUrl),
        title,
        description,
        imageUrl,
        articleUrl,
        category: category || categoryKey,
        categoryKey,
        publishedAt: null,
        language,
        source: 'News.lk',
      });
    }

    match = cardPattern.exec(html);
  }

  return { thumbnailsByUrl, articles };
}

export function detectAntiBotResponse(status: number, contentType: string, bodySample: string): boolean {
  if (status === 307 || status === 403 || status === 429 || status === 503) {
    if (/sucuri_cloudproxy|javascript is required|cf-browser-verification|captcha/i.test(bodySample)) {
      return true;
    }
  }
  if (contentType.includes('text/html') && /sucuri_cloudproxy/i.test(bodySample)) {
    return true;
  }
  return false;
}
