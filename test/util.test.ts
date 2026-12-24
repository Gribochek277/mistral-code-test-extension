import assert from "node:assert/strict";
import test from "node:test";
import type { SourceHit } from "../deep-research/lib/types.ts";
import { decodeEntities, dedupeHits, escapeHtml, htmlToText, scoreHits, slugify } from "../deep-research/lib/util.ts";

test("htmlToText removes scripts, styles and tags", () => {
	const html = `<html><head><style>body{color:red}</style><script>alert(1)</script></head><body><p>Hello <b>world</b></p><p>Second<br>line</p></body></html>`;
	const text = htmlToText(html);
	assert.ok(!text.includes("alert"));
	assert.ok(!text.includes("color:red"));
	assert.ok(text.includes("Hello world"));
	assert.ok(text.includes("Second\nline"));
});

test("decodeEntities handles named and numeric entities", () => {
	assert.equal(decodeEntities("Tom &amp; Jerry &lt;3 &#65;&#x42; &quot;x&quot;"), "Tom & Jerry <3 AB \"x\"");
});

test("escapeHtml escapes markup characters", () => {
	assert.equal(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;");
});

test("slugify keeps unicode letters and truncates", () => {
	assert.equal(slugify("Deep Research: ML & AI!"), "deep-research-ml-ai");
	assert.equal(slugify("Глубокое исследование"), "глубокое-исследование");
	assert.equal(slugify("***"), "deep-research");
	assert.ok(slugify("x".repeat(200)).length <= 60);
});

test("dedupeHits removes duplicates by normalized url", () => {
	const hit = (id: string, url: string): SourceHit => ({ id, title: id, url, source: "test", snippet: "" });
	const result = dedupeHits([hit("1", "https://a.com/x"), hit("2", "https://a.com/x/"), hit("3", "https://b.com")]);
	assert.equal(result.length, 2);
	assert.equal(result[0].id, "1");
});

test("scoreHits ranks title matches higher", () => {
	const hits: SourceHit[] = [
		{ id: "1", title: "Machine learning overview", url: "https://a.com", source: "test", snippet: "other" },
		{ id: "2", title: "Unrelated", url: "https://b.com", source: "test", snippet: "machine learning in passing" },
	];
	const scored = scoreHits(hits, ["machine learning"]).sort((a, b) => b.score - a.score);
	assert.equal(scored[0].hit.id, "1");
	assert.ok(scored[0].score > scored[1].score);
});
