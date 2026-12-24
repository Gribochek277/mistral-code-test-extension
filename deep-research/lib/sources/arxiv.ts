import type { SourceAdapter, SourceHit } from "../types.ts";
import { decodeEntities, fetchText } from "../util.ts";

function matchTag(entry: string, tag: string): string {
	const match = entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
	return match ? decodeEntities(match[1].replace(/\s+/g, " ").trim()) : "";
}

export function parseArxivFeed(xml: string): SourceHit[] {
	const entries = xml.split("<entry>").slice(1);
	return entries.map((entry) => {
		const body = entry.split("</entry>")[0];
		const id = matchTag(body, "id");
		return {
			id: `arxiv:${id}`,
			title: matchTag(body, "title"),
			url: id,
			source: "arxiv",
			snippet: matchTag(body, "summary"),
			published: matchTag(body, "published").slice(0, 10),
		};
	});
}

export function createArxivAdapter(): SourceAdapter {
	return {
		name: "arxiv",
		minIntervalMs: 3000,
		search: async (query, maxResults, options) => {
			const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=${maxResults}`;
			const xml = await fetchText(url, {}, options.timeoutMs);
			return parseArxivFeed(xml);
		},
	};
}
