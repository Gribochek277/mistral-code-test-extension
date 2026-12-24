import type { SourceHit } from "./types.ts";
import { escapeHtml } from "./util.ts";

const SOURCES_TITLES: Record<string, string> = {
	en: "Sources",
	ru: "Источники",
	uk: "Джерела",
	de: "Quellen",
	fr: "Sources",
	es: "Fuentes",
};

function renderInline(text: string): string {
	const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\[(\d+)\]|(https?:\/\/[^\s)<]+)/g;
	let result = "";
	let last = 0;
	let match: RegExpExecArray | null;
	while ((match = pattern.exec(text)) !== null) {
		result += escapeHtml(text.slice(last, match.index));
		if (match[1] !== undefined) {
			result += `<strong>${escapeHtml(match[1])}</strong>`;
		} else if (match[2] !== undefined) {
			result += `<a href="${escapeHtml(match[3])}" target="_blank" rel="noopener">${escapeHtml(match[2])}</a>`;
		} else if (match[4] !== undefined) {
			result += `<a class="cite" href="#source-${match[4]}">[${match[4]}]</a>`;
		} else if (match[5] !== undefined) {
			result += `<a href="${escapeHtml(match[5])}" target="_blank" rel="noopener">${escapeHtml(match[5])}</a>`;
		}
		last = match.index + match[0].length;
	}
	return result + escapeHtml(text.slice(last));
}

export function renderMarkdown(markdown: string): string {
	const html: string[] = [];
	let paragraph: string[] = [];
	let list: { ordered: boolean; items: string[] } | null = null;

	const flushParagraph = () => {
		if (paragraph.length > 0) {
			html.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
			paragraph = [];
		}
	};
	const flushList = () => {
		if (list) {
			const tag = list.ordered ? "ol" : "ul";
			html.push(`<${tag}>${list.items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</${tag}>`);
			list = null;
		}
	};

	for (const rawLine of markdown.split("\n")) {
		const line = rawLine.trim();
		if (!line) {
			flushParagraph();
			flushList();
			continue;
		}
		const heading = line.match(/^(#{1,3})\s+(.*)$/);
		if (heading) {
			flushParagraph();
			flushList();
			const level = heading[1].length;
			html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
			continue;
		}
		const unordered = line.match(/^[-*]\s+(.*)$/);
		const ordered = line.match(/^\d+\.\s+(.*)$/);
		if (unordered || ordered) {
			flushParagraph();
			const isOrdered = Boolean(ordered);
			if (!list || list.ordered !== isOrdered) {
				flushList();
				list = { ordered: isOrdered, items: [] };
			}
			list.items.push((unordered ?? ordered)![1]);
			continue;
		}
		flushList();
		paragraph.push(line);
	}
	flushParagraph();
	flushList();
	return html.join("\n");
}

export interface ArticleHtmlOptions {
	topic: string;
	language: string;
	articleMarkdown: string;
	sources: SourceHit[];
	date: string;
}

export function renderArticleHtml(options: ArticleHtmlOptions): string {
	const bodyLines = [...options.articleMarkdown.split("\n")];
	let title = options.topic;
	const titleIndex = bodyLines.findIndex((line) => line.startsWith("# "));
	if (titleIndex !== -1) {
		title = bodyLines[titleIndex].slice(2).trim() || title;
		bodyLines.splice(titleIndex, 1);
	}
	const body = renderMarkdown(bodyLines.join("\n"));
	const sourcesTitle = SOURCES_TITLES[options.language] ?? "Sources";
	const sources = options.sources
		.map(
			(hit, index) => `      <li id="source-${index + 1}">
        <span class="source-title">${escapeHtml(hit.title)}</span>
        <span class="source-meta">${escapeHtml(hit.source)}${hit.published ? ` · ${escapeHtml(hit.published)}` : ""}</span>
        <a href="${escapeHtml(hit.url)}" target="_blank" rel="noopener">${escapeHtml(hit.url)}</a>
      </li>`,
		)
		.join("\n");

	return `<!DOCTYPE html>
<html lang="${escapeHtml(options.language)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; max-width: 760px; margin: 0 auto; padding: 32px 20px; line-height: 1.65; color: #1c1c1e; background: #ffffff; }
    header { border-bottom: 2px solid #e5e5ea; margin-bottom: 24px; padding-bottom: 16px; }
    h1 { font-size: 1.8em; line-height: 1.25; margin: 0 0 8px; }
    h2 { font-size: 1.35em; margin-top: 1.6em; }
    h3 { font-size: 1.15em; margin-top: 1.4em; }
    .meta { color: #6e6e73; font-size: 0.9em; margin: 0; }
    a { color: #0a64d8; text-decoration: none; }
    a:hover { text-decoration: underline; }
    a.cite { font-size: 0.85em; vertical-align: super; margin-left: 2px; }
    .sources { margin-top: 40px; border-top: 2px solid #e5e5ea; padding-top: 16px; }
    .sources ol { padding-left: 22px; }
    .sources li { margin-bottom: 12px; word-break: break-word; }
    .source-title { display: block; font-weight: 600; }
    .source-meta { display: block; color: #6e6e73; font-size: 0.85em; }
    .sources li a { font-size: 0.85em; }
    footer { margin-top: 32px; color: #6e6e73; font-size: 0.8em; border-top: 1px solid #e5e5ea; padding-top: 12px; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(title)}</h1>
    <p class="meta">Topic: ${escapeHtml(options.topic)} · ${escapeHtml(options.date)} · ${options.sources.length} sources · Deep Research for Pi</p>
  </header>
  <main>
${body}
  </main>
  <section class="sources">
    <h2>${escapeHtml(sourcesTitle)}</h2>
    <ol>
${sources}
    </ol>
  </section>
  <footer>Generated by the pi-deep-research extension</footer>
</body>
</html>
`;
}
