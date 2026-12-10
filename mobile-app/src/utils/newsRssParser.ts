import type { NewsArticle, NewsCategoryKey, NewsLanguage } from '@/domain/news';
import {
  resolveRelativeNewsUrl,
  validateNewsArticleUrl,
  validateNewsImageUrl,
} from './newsUrl';

const NAMED_ENTITIES = new Map<string, string>([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', ' '],
  ['ndash', '–'],
  ['mdash', '—'],
  ['lsquo', '‘'],
  ['rsquo', '’'],
  ['ldquo', '“'],
  ['rdquo', '”'],
  ['hellip', '…'],
]);

const TAG_PATTERNS = new Map<string, RegExp>([
  ['title', /<title\b[^>]*>([\s\S]*?)<\/title>/i],
  ['link', /<link\b[^>]*>([\s\S]*?)<\/link>/i],
  ['description', /<description\b[^>]*>([\s\S]*?)<\/description>/i],
  ['summary', /<summary\b[^>]*>([\s\S]*?)<\/summary>/i],
  ['content:encoded', /<content:encoded\b[^>]*>([\s\S]*?)<\/content:encoded>/i],
  ['pubDate', /<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i],
  ['published', /<published\b[^>]*>([\s\S]*?)<\/published>/i],
  ['updated', /<updated\b[^>]*>([\s\S]*?)<\/updated>/i],
  ['dc:date', /<dc:date\b[^>]*>([\s\S]*?)<\/dc:date>/i],
  ['category', /<category\b[^>]*>([\s\S]*?)<\/category>/i],
]);

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith('#x')) {
      const code = Number.parseInt(lower.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    if (lower.startsWith('#')) {
      const code = Number.parseInt(lower.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    return NAMED_ENTITIES.get(lower) ?? match;
  });
}

export function stripHtmlMarkup(raw: string): string {
  if (!raw) return '';
  const withoutScripts = raw
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  const withoutTags = withoutScripts.replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withoutTags)
    .replace(/\u200B/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizePublishedDate(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString();
}

/**
 * Deterministic 32-bit FNV-1a hash for stable, URL-safe article identifiers.
 */
export function stableArticleId(language: NewsLanguage, articleUrl: string): string {
  const normalized = articleUrl.toLowerCase().replace(/\/+$/, '');
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `newslk_${language}_${(hash >>> 0).toString(36)}`;
}

export function inferCategoryKey(
  articleUrl: string,
  rawCategory: string,
  fallback: Exclude<NewsCategoryKey, 'all'> = 'general',
): Exclude<NewsCategoryKey, 'all'> {
  const path = articleUrl.toLowerCase();
  const label = rawCategory.toLowerCase();
  if (path.includes('/current-affairs') || label.includes('current') || label.includes('කාලීන') || label.includes('நடப்பு')) {
    return 'current_affairs';
  }
  if (path.includes('/economy-development') || label.includes('econom') || label.includes('ආර්ථික') || label.includes('பொருளாதார')) {
    return 'economy_development';
  }
  if (path.includes('/district-news') || label.includes('district') || label.includes('දිස්ත්‍රික්') || label.includes('மாவட்ட')) {
    return 'district_news';
  }
  if (path.includes('/parliament') || label.includes('parliament') || label.includes('පාර්ලිමේන්තු') || label.includes('பாராளுமன்ற')) {
    return 'parliament';
  }
  if (path.includes('/cabinet-decisions') || label.includes('cabinet') || label.includes('කැබිනට්') || label.includes('அமைச்சரவை')) {
    return 'cabinet_decisions';
  }
  if (path.includes('/press-release') || label.includes('press') || label.includes('මාධ්‍ය') || label.includes('ஊடக')) {
    return 'press_releases';
  }
  if (path.includes('/sports') || label.includes('sport') || label.includes('ක්‍රීඩා') || label.includes('விளையாட்டு')) {
    return 'sports';
  }
  if (path.includes('/foreign') || label.includes('foreign') || label.includes('විදෙස්') || label.includes('வெளிநாட்டு')) {
    return 'foreign_affairs';
  }
  if (path.includes('/art-cultural') || label.includes('art') || label.includes('cultur') || label.includes('සංස්කෘතික') || label.includes('கலை')) {
    return 'arts_culture';
  }
  if (path.includes('/features') || label.includes('feature') || label.includes('විශේෂාංග') || label.includes('ஆக்கங்கள்')) {
    return 'features';
  }
  return fallback;
}

function unwrapCdata(raw: string): string {
  const trimmed = raw.trim();
  const cdataMatch = /^<!\[CDATA\[([\s\S]*?)\]\]>$/i.exec(trimmed);
  return cdataMatch?.[1] ?? trimmed;
}

function extractTagContent(block: string, tagName: string): string | null {
  const pattern = TAG_PATTERNS.get(tagName);
  if (!pattern) return null;
  const match = pattern.exec(block);
  if (!match?.[1]) return null;
  return unwrapCdata(match[1]);
}

function extractImageFromXmlBlock(block: string, rawDescription: string | null, baseUrl: string): string | null {
  // Priority 1: <media:thumbnail url="...">
  const mediaThumb = /<media:thumbnail\b[^>]*\burl=["']([^"']+)["']/i.exec(block);
  if (mediaThumb?.[1]) {
    const valid = validateNewsImageUrl(mediaThumb[1], baseUrl);
    if (valid) return valid;
  }

  // Priority 2: <media:content url="..."> or <enclosure url="..." type="image/...">
  const mediaContent = /<media:content\b[^>]*\burl=["']([^"']+)["']/i.exec(block);
  if (mediaContent?.[1]) {
    const valid = validateNewsImageUrl(mediaContent[1], baseUrl);
    if (valid) return valid;
  }

  const enclosure = /<enclosure\b[^>]*\burl=["']([^"']+)["'][^>]*>/i.exec(block);
  if (enclosure?.[1] && (!/type=/i.test(enclosure[0]) || /type=["']image\//i.test(enclosure[0]))) {
    const valid = validateNewsImageUrl(enclosure[1], baseUrl);
    if (valid) return valid;
  }

  // Priority 3: <img> inside RSS description HTML
  if (rawDescription) {
    const imgPattern = /<img\b[^>]*\bsrc=["']([^"']+)["']/gi;
    let imgMatch = imgPattern.exec(rawDescription);
    while (imgMatch) {
      if (imgMatch[1]) {
        const valid = validateNewsImageUrl(imgMatch[1], baseUrl);
        if (valid) return valid;
      }
      imgMatch = imgPattern.exec(rawDescription);
    }
  }

  return null;
}

function truncateExcerpt(text: string, maxLength = 220): string | null {
  const cleaned = text.trim();
  if (!cleaned) return null;
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength - 1).trimEnd()}…`;
}

export interface ParseFeedOptions {
  language: NewsLanguage;
  baseUrl: string;
  defaultCategoryKey?: Exclude<NewsCategoryKey, 'all'>;
}

/**
 * Parses official News.lk RSS 2.0 or Atom XML safely without evaluating DTDs or external entities.
 */
export function parseNewsRssXml(xml: string, options: ParseFeedOptions): NewsArticle[] {
  if (!xml || typeof xml !== 'string') return [];

  // Strip DTD/ENTITY declarations defensively so external entities are never processed.
  let sanitized = xml;
  const doctypeStart = sanitized.search(/<!DOCTYPE\b/i);
  if (doctypeStart !== -1) {
    const bracketOpen = sanitized.indexOf('[', doctypeStart);
    const simpleEnd = sanitized.indexOf('>', doctypeStart);
    if (bracketOpen !== -1 && (simpleEnd === -1 || bracketOpen < simpleEnd)) {
      const bracketClose = sanitized.indexOf(']>', bracketOpen);
      if (bracketClose !== -1) {
        sanitized = sanitized.slice(0, doctypeStart) + sanitized.slice(bracketClose + 2);
      }
    } else if (simpleEnd !== -1) {
      sanitized = sanitized.slice(0, doctypeStart) + sanitized.slice(simpleEnd + 1);
    }
  }
  sanitized = sanitized.replace(/<!ENTITY\b[^>]*>/gi, '');

  const isRss = /<item\b/i.test(sanitized);
  const isAtom = !isRss && /<entry\b/i.test(sanitized);
  if (!isRss && !isAtom) return [];

  const blockPattern = isRss
    ? /<item\b[^>]*>([\s\S]*?)<\/item>/gi
    : /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;

  const articles: NewsArticle[] = [];
  let match = blockPattern.exec(sanitized);

  while (match && articles.length < 100) {
    const block = match[1] ?? '';
    const rawTitle = extractTagContent(block, 'title');
    const title = rawTitle ? stripHtmlMarkup(rawTitle).slice(0, 300) : '';

    let rawLink = extractTagContent(block, 'link');
    if (!rawLink && isAtom) {
      const atomLink = /<link\b[^>]*\bhref=["']([^"']+)["']/i.exec(block);
      rawLink = atomLink?.[1] ?? null;
    }
    const resolvedLink = rawLink ? resolveRelativeNewsUrl(decodeHtmlEntities(rawLink), options.baseUrl) : null;
    const articleUrl = resolvedLink ? validateNewsArticleUrl(resolvedLink) : null;

    if (title && articleUrl) {
      const rawDesc =
        extractTagContent(block, 'description') ??
        extractTagContent(block, 'summary') ??
        extractTagContent(block, 'content:encoded');
      const description = rawDesc ? truncateExcerpt(stripHtmlMarkup(rawDesc)) : null;

      const rawDate =
        extractTagContent(block, 'pubDate') ??
        extractTagContent(block, 'published') ??
        extractTagContent(block, 'updated') ??
        extractTagContent(block, 'dc:date');
      const publishedAt = normalizePublishedDate(rawDate ? stripHtmlMarkup(rawDate) : null);

      const rawCategory = extractTagContent(block, 'category');
      const category = rawCategory ? stripHtmlMarkup(rawCategory).slice(0, 120) : '';
      const categoryKey = inferCategoryKey(
        articleUrl,
        category,
        options.defaultCategoryKey ?? 'general',
      );

      const imageUrl = extractImageFromXmlBlock(block, rawDesc, options.baseUrl);

      articles.push({
        id: stableArticleId(options.language, articleUrl),
        title,
        description,
        imageUrl,
        articleUrl,
        category: category || categoryKey,
        categoryKey,
        publishedAt,
        language: options.language,
        source: 'News.lk',
      });
    }

    match = blockPattern.exec(sanitized);
  }

  return articles;
}

export function deduplicateAndSortArticles(articles: readonly NewsArticle[]): NewsArticle[] {
  const byKey = new Map<string, NewsArticle>();

  for (const item of articles) {
    const key = item.id;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      continue;
    }
    // Prefer richer metadata (imageUrl, description, publishedAt, specific categoryKey)
    byKey.set(key, {
      ...existing,
      imageUrl: existing.imageUrl ?? item.imageUrl,
      description: existing.description ?? item.description,
      publishedAt: existing.publishedAt ?? item.publishedAt,
      categoryKey:
        existing.categoryKey === 'general' && item.categoryKey !== 'general'
          ? item.categoryKey
          : existing.categoryKey,
      category:
        existing.categoryKey === 'general' && item.categoryKey !== 'general'
          ? item.category
          : existing.category,
    });
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const timeA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const timeB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return timeB - timeA;
  });
}
