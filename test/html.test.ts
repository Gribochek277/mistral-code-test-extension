import assert from "node:assert/strict";
import test from "node:test";
import { renderArticleHtml, renderMarkdown } from "../deep-research/lib/html.ts";

test("renderMarkdown renders headings, paragraphs, bold and lists", () => {
	const markdown = `# Title

Intro with **bold** text.

## Section

- first item
- second item

1. one
2. two
`;
	const html = renderMarkdown(markdown);
	assert.ok(html.includes("<h1>Title</h1>"));
	assert.ok(html.includes("<h2>Section</h2>"));
	assert.ok(html.includes("<p>Intro with <strong>bold</strong> text.</p>"));
	assert.ok(html.includes("<ul><li>first item</li><li>second item</li></ul>"));
	assert.ok(html.includes("<ol><li>one</li><li>two</li></ol>"));
});

test("renderMarkdown converts citations and links without nesting anchors", () => {
	const html = renderMarkdown("Claim [1] and [site](https://example.com/page).");
	assert.ok(html.includes('<a class="cite" href="#source-1">[1]</a>'));
	assert.ok(html.includes('<a href="https://example.com/page" target="_blank" rel="noopener">site</a>'));
	assert.equal(html.match(/<a /g)?.length, 2);
});

test("renderMarkdown escapes HTML in source text", () => {
	const html = renderMarkdown("<script>alert(1)</script> & text");
	assert.ok(!html.includes("<script>"));
	assert.ok(html.includes("&lt;script&gt;"));
	assert.ok(html.includes("&amp;"));
});

test("renderArticleHtml extracts title, localizes sources and anchors citations", () => {
	const html = renderArticleHtml({
		topic: "тестовая тема",
		language: "ru",
		articleMarkdown: "# Заголовок статьи\n\nТезис [1].",
		sources: [
			{ id: "1", title: "Источник один", url: "https://a.com", source: "wikipedia", snippet: "", published: "2024-01-01" },
		],
		date: "2026-01-01",
	});
	assert.ok(html.includes("<title>Заголовок статьи</title>"));
	assert.ok(html.includes('<html lang="ru">'));
	assert.ok(html.includes("<h2>Источники</h2>"));
	assert.ok(html.includes('id="source-1"'));
	assert.ok(html.includes('href="#source-1"'));
	assert.ok(html.includes("1 sources"));
});

test("renderArticleHtml falls back to topic when no title heading", () => {
	const html = renderArticleHtml({
		topic: "Some topic",
		language: "en",
		articleMarkdown: "Just text.",
		sources: [],
		date: "2026-01-01",
	});
	assert.ok(html.includes("<title>Some topic</title>"));
	assert.ok(html.includes("<h2>Sources</h2>"));
});
