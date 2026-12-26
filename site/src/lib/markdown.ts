import { Marked, type Tokens } from 'marked';
import sanitizeHtml from 'sanitize-html';

export interface MarkdownOptions {
  /** Turns a link written in the file into an absolute URL. */
  resolveUrl: (href: string) => string;
  /**
   * What to do with raw HTML. READMEs drop it. Skills, agents, and commands show it as text,
   * because a reviewer has to see everything Claude will read.
   */
  rawHtml: 'drop' | 'show';
  /** The highest heading level the page has room for. */
  topHeading: number;
}

const escapeHtml = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const isExternal = (href: string) => /^[a-z][a-z0-9+.-]*:|^\/\//i.test(href);

/** Renders untrusted Markdown. The result has no raw HTML, scripts, images, or unsafe links. */
export function renderMarkdown(source: string, options: MarkdownOptions): string {
  const url = (href: string) => (isExternal(href) || href.startsWith('#') ? href : options.resolveUrl(href));
  const marked = new Marked({
    renderer: {
      html({ text, block }: Tokens.HTML | Tokens.Tag) {
        if (options.rawHtml === 'drop') return '';
        return block ? `<pre><code>${escapeHtml(text)}</code></pre>` : escapeHtml(text);
      },
      heading({ tokens, depth }: Tokens.Heading) {
        const level = Math.min(6, depth + options.topHeading - 1);
        return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>`;
      },
      link({ href, tokens }: Tokens.Link) {
        return `<a href="${escapeHtml(url(href))}">${this.parser.parseInline(tokens)}</a>`;
      },
      // A page view must not load anything from another site, so images become links.
      image({ href, text }: Tokens.Image) {
        const target = url(href);
        const host = /^https?:\/\/([^/]+)/i.exec(target)?.[1] ?? '';
        return `Image: <a href="${escapeHtml(target)}">${escapeHtml(text || 'untitled')}</a>${host ? ` (opens ${escapeHtml(host)})` : ''}`;
      },
    },
  });
  // An image inside a link would nest two <a> elements, so the outer link is dropped.
  const unlinked = source.replace(/\[(!\[[^\]]*\]\([^)]*\))\]\([^)]*\)/g, '$1');
  return sanitizeHtml(marked.parse(unlinked, { async: false }), {
    allowedTags: [
      'a', 'blockquote', 'br', 'code', 'del', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr',
      'li', 'ol', 'p', 'pre', 'strong', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul',
    ],
    allowedAttributes: { a: ['href'], ol: ['start'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
  });
}

/** The words of already rendered HTML, for search and excerpts. */
export function htmlToText(html: string): string {
  const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
  return html
    .replace(/<[^>]*>/g, (tag) => (/^<\/?(a|code|em|strong|del)\b/i.test(tag) ? '' : ' '))
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => entities[name] ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}
