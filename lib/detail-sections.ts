export type DetailSectionKey = 'overview' | 'features' | 'useCases' | 'howTo' | 'pricing' | 'faq' | 'other';

export type DetailSection = {
  key: DetailSectionKey;
  markdown: string;
};

type RawBlock = {
  level: number;
  heading: string;
  bodyLines: string[];
};

const SECTION_ORDER: DetailSectionKey[] = ['overview', 'features', 'useCases', 'howTo', 'pricing', 'faq', 'other'];

export const SECTION_ANCHORS: Record<DetailSectionKey, string> = {
  overview: 'overview',
  features: 'features',
  useCases: 'use-cases',
  howTo: 'how-to',
  pricing: 'pricing',
  faq: 'faq',
  other: 'more-details',
};

const FAQ_PATTERN =
  /(frequently asked|faq|常见问题|常見問題|よくある質問|häufig gestellte|preguntas frecuentes|perguntas frequentes|частые вопросы|вопросы и ответы)/;
const HOW_TO_PATTERN =
  /^(how to use|how it works|how does\b.*\bwork|getting started|setup|setup and use|installation|quick start|使用方法|如何使用|怎么用|如何运作|工作原理|开始使用|使い方|インストール)/;
const PRICING_PATTERN = /(pricing|price|plans?\b|定价|价格|收费|料金|価格|preise|precios|tarifs|preços|цены|тарифы)/;
const USE_CASES_PATTERN =
  /(use cases?|who is it for|best for|ideal for|应用场景|使用场景|适用|活用例|anwendungsfälle|casos de uso|cas d’usage|casos de uso|сценарии)/;
const FEATURES_PATTERN =
  /(key features?|features?|capabilities|功能|能力|特点|特性|主な機能|funktionen|funciones|fonctionnalités|recursos|возможности)/;
const OVERVIEW_PATTERN =
  /(overview|introduction|about\b|summary|概览|概要|简介|概述|überblick|descripción general|présentation|visão geral|обзор)/;
const WHAT_IS_PATTERN = /^(what is|what's|what are|what does)\b|是什么|是什麼|とは/;
const QUESTION_PATTERN = /^(what|how|can|is|are|do|does|did|will|why|when|where|who|which)\b/;

export function classifyDetailHeading(heading: string): DetailSectionKey {
  const normalized = heading.trim().toLowerCase().replace(/\s+/g, ' ');
  if (FAQ_PATTERN.test(normalized)) return 'faq';
  if (HOW_TO_PATTERN.test(normalized)) return 'howTo';
  if (PRICING_PATTERN.test(normalized)) return 'pricing';
  if (USE_CASES_PATTERN.test(normalized)) return 'useCases';
  if (FEATURES_PATTERN.test(normalized)) return 'features';
  if (OVERVIEW_PATTERN.test(normalized)) return 'overview';
  if (WHAT_IS_PATTERN.test(normalized)) return 'overview';
  if (heading.trim().endsWith('?') || heading.trim().endsWith('？') || QUESTION_PATTERN.test(normalized)) return 'faq';
  return 'other';
}

function isGenericHeading(key: DetailSectionKey, heading: string) {
  const normalized = heading
    .trim()
    .toLowerCase()
    .replace(/[?.!！？:：]+$/g, '')
    .trim();
  if (key === 'overview') return true;
  if (key === 'features') {
    return /^(key |core )?(features?|capabilities|feature highlights)$|^(功能|特点|特性|主な機能)$/.test(normalized);
  }
  if (key === 'pricing') return /^(pricing|price|pricing plans|plans?)$|^(价格|定价|收费)$/.test(normalized);
  if (key === 'howTo') {
    return /^(how to use|how it works|how does .* work|getting started|setup and use|installation)$/.test(normalized);
  }
  if (key === 'useCases') return /^(use cases?|who is it for|best for|ideal for)$/.test(normalized);
  return false;
}

function blockToMarkdown(key: DetailSectionKey, block: RawBlock) {
  const body = block.bodyLines.join('\n').trim();
  const keepHeading = key === 'faq' || key === 'other' || !isGenericHeading(key, block.heading);
  if (!keepHeading) return body;
  const headingLine = `${'#'.repeat(Math.min(Math.max(block.level, 2), 4))} ${block.heading}`;
  return body ? `${headingLine}\n\n${body}` : headingLine;
}

export function parseDetailSections(detail: string | null | undefined): DetailSection[] {
  if (!detail || !detail.trim()) return [];

  const lines = detail.replace(/\r\n?/g, '\n').split('\n');
  const preludeLines: string[] = [];
  const blocks: RawBlock[] = [];

  lines.forEach((line) => {
    const match = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (match) {
      const level = match[1].length;
      const heading = match[2].trim();
      if (level === 1) return;
      const current = blocks[blocks.length - 1];
      if (current && level > current.level) {
        current.bodyLines.push(line);
        return;
      }
      blocks.push({ level, heading, bodyLines: [] });
      return;
    }
    if (!blocks.length) preludeLines.push(line);
    else blocks[blocks.length - 1].bodyLines.push(line);
  });

  const grouped = new Map<DetailSectionKey, string[]>();
  const pushBlock = (key: DetailSectionKey, markdown: string) => {
    if (!markdown.trim()) return;
    const list = grouped.get(key) || [];
    list.push(markdown.trim());
    grouped.set(key, list);
  };

  const prelude = preludeLines.join('\n').trim();
  if (prelude) pushBlock('overview', prelude);

  blocks.forEach((block) => {
    const key = classifyDetailHeading(block.heading);
    pushBlock(key, blockToMarkdown(key, block));
  });

  return SECTION_ORDER.filter((key) => grouped.has(key)).map((key) => ({
    key,
    markdown: (grouped.get(key) || []).join('\n\n'),
  }));
}
