/**
 * The optional extras around a piece of writing: TL;DR, FAQs and Sources (all edited in Pages CMS).
 * An empty box in the CMS can arrive as '', null or not at all; every helper treats those the same: nothing to show.
 */
// part of Astro itself (it renders the pieces), so this adds no dependency
import { createMarkdownProcessor } from '@astrojs/markdown-remark';

const processor = createMarkdownProcessor({ syntaxHighlight: false });
/** Markdown from a CMS box to HTML, at build time. */
export const markdown = async (text?: string | null) => (text?.trim() ? (await (await processor).render(text.trim())).code : '');

export type Faq = { question: string; answer: string };
/** Only complete pairs: a half-filled row in the CMS never shows on the site. */
export const completeFaqs = (list?: { question?: string | null; answer?: string | null }[] | null): Faq[] =>
  (list ?? []).flatMap((f) => (f.question?.trim() && f.answer?.trim() ? [{ question: f.question.trim(), answer: f.answer.trim() }] : []));

export type Source = { title: string; url?: string; domain?: string };
const URL_RE = /https?:\/\/[^\s<>"]+/;
/** "[Title](https://…)", reading the address with its own brackets balanced, as in Wikipedia's "…/Crow_(bird)" */
const MD_LINK = /\[((?:\\.|\[[^\]]*\]|[^\[\]])+)\]\(<?(https?:\/\/(?:[^\s()<>]|\([^\s()]*\))+)>?(?:\s+"[^"]*")?\)/;

const domainOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return undefined; } };
const tidy = (s: string) => s.replace(/\\([\[\]()*_.])/g, '$1').replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
/** A bare address: drop the sentence's punctuation, and a closing bracket that was opened before the address */
const tidyUrl = (url: string) => {
  let u = url.replace(/[.,;:!?'”’]+$/, '');
  while (u.endsWith(')') && u.split(')').length > u.split('(').length) u = u.slice(0, -1);
  return u;
};

/**
 * A pasted list of sources, one per line, in whatever shape it was copied:
 *   1. [Title](https://…)   ·   Title https://…   ·   Title: https://…   ·   https://…   ·   Title, with its address on the next line
 * Numbers and bullets at the start are dropped; the page numbers the list itself, in the same order.
 */
export const parseSources = (text?: string | null): Source[] => {
  const out: Source[] = [];
  let joinable = false;                                   // the last line was a title still waiting for its address
  for (const raw of (text ?? '').split(/\r?\n/)) {
    const line = raw.trim().replace(/^(?:\[\d{1,3}\](?!\()|\d{1,3}\\?[.)](?=\s|\[|https?:)|[-*•](?=\s))\s*/, '').replace(/\\$/, '').trim();
    if (!line) continue;
    const link = line.match(MD_LINK);
    const bare = link ? null : line.match(URL_RE);
    const url = link ? link[2] : bare ? tidyUrl(bare[0]) : undefined;
    const title = tidy(link ? line.replace(link[0], () => link[1]) : bare ? line.replace(url!, '').replace(/\(\s*\)|<\s*>|\[\s*\]/, '').replace(/[\s:|,;–—-]+\.?\s*$/, '') : line);
    const domain = url && domainOf(url);
    const onlyUrl = url && (!title || URL_RE.test(title));
    if (onlyUrl && joinable) { Object.assign(out[out.length - 1], { url, domain }); joinable = false; continue; }
    out.push({ title: onlyUrl ? url!.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : title, url, domain });
    joinable = !url;
  }
  return out;
};
