import assert from "node:assert/strict";
import test from "node:test";
import { parseArxivFeed } from "../deep-research/lib/sources/arxiv.ts";
import { parseCrossrefSearch } from "../deep-research/lib/sources/crossref.ts";
import { parseExaSearch } from "../deep-research/lib/sources/exa.ts";
import { parseHnSearch } from "../deep-research/lib/sources/hackernews.ts";
import { parseSemanticScholarSearch } from "../deep-research/lib/sources/semanticScholar.ts";
import { parseTavilySearch } from "../deep-research/lib/sources/tavily.ts";
import { parseWikipediaExtract, parseWikipediaSearch } from "../deep-research/lib/sources/wikipedia.ts";

test("parseWikipediaSearch maps results to hits", () => {
	const hits = parseWikipediaSearch(
		{ query: { search: [{ pageid: 42, title: "Artificial intelligence", snippet: "Field of <span class=\"searchmatch\">study</span>" }] } },
		"en",
	);
	assert.equal(hits.length, 1);
	assert.equal(hits[0].id, "wikipedia:42");
	assert.equal(hits[0].url, "https://en.wikipedia.org/wiki/Artificial_intelligence");
	assert.equal(hits[0].snippet, "Field of study");
});

test("parseWikipediaExtract returns first page extract", () => {
	const extract = parseWikipediaExtract({ query: { pages: { "42": { title: "AI", extract: "Full text." } } } });
	assert.equal(extract, "Full text.");
	assert.equal(parseWikipediaExtract({}), "");
});

test("parseArxivFeed parses atom entries", () => {
	const xml = `<?xml version="1.0"?><feed><entry>
<id>http://arxiv.org/abs/1234.5678v1</id>
<title>Deep   Learning</title>
<summary>We study &quot;deep&quot; networks.</summary>
<published>2024-05-01T00:00:00Z</published>
</entry><entry>
<id>http://arxiv.org/abs/1234.5679v2</id>
<title>Other paper</title>
<summary>Another summary.</summary>
<published>2024-06-01T00:00:00Z</published>
</entry></feed>`;
	const hits = parseArxivFeed(xml);
	assert.equal(hits.length, 2);
	assert.equal(hits[0].title, "Deep Learning");
	assert.equal(hits[0].url, "http://arxiv.org/abs/1234.5678v1");
	assert.equal(hits[0].snippet, 'We study "deep" networks.');
	assert.equal(hits[0].published, "2024-05-01");
});

test("parseHnSearch prefers external url and falls back to item page", () => {
	const hits = parseHnSearch({
		hits: [
			{ objectID: "1", title: "Show HN: Tool", url: "https://tool.example.com", created_at: "2024-01-01T00:00:00Z", points: 100, story_text: null },
			{ objectID: "2", title: "Ask HN: Question", url: null, created_at: "2024-01-02T00:00:00Z", points: 5, story_text: "details" },
		],
	});
	assert.equal(hits[0].url, "https://tool.example.com");
	assert.equal(hits[0].snippet, "Points: 100");
	assert.equal(hits[1].url, "https://news.ycombinator.com/item?id=2");
	assert.ok(hits[1].snippet.includes("details"));
});

test("parseSemanticScholarSearch maps papers", () => {
	const hits = parseSemanticScholarSearch({
		data: [{ paperId: "abc", title: "Paper", abstract: "Abstract text.", year: 2023, url: null }],
	});
	assert.equal(hits[0].url, "https://www.semanticscholar.org/paper/abc");
	assert.equal(hits[0].snippet, "Abstract text.");
	assert.equal(hits[0].published, "2023");
});

test("parseCrossrefSearch strips JATS abstract and builds doi url", () => {
	const hits = parseCrossrefSearch({
		message: {
			items: [
				{
					DOI: "10.1000/test",
					title: ["Article"],
					abstract: "<jats:p>Some <b>bold</b> abstract.</jats:p>",
					published: { "date-parts": [[2024, 3]] },
				},
			],
		},
	});
	assert.equal(hits[0].url, "https://doi.org/10.1000/test");
	assert.equal(hits[0].snippet, "Some bold abstract.");
	assert.equal(hits[0].published, "2024-3");
});

test("parseTavilySearch and parseExaSearch map results with content", () => {
	const tavily = parseTavilySearch({ results: [{ title: "T", url: "https://t.com", content: "Tavily content" }] });
	assert.equal(tavily[0].content, "Tavily content");
	assert.equal(tavily[0].source, "tavily");
	const exa = parseExaSearch({ results: [{ title: "E", url: "https://e.com", text: "Exa full text" }] });
	assert.equal(exa[0].content, "Exa full text");
	assert.equal(exa[0].source, "exa");
});
