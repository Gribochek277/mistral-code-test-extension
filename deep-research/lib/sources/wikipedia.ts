import type { SourceAdapter, SourceHit } from "../types.ts";
import { fetchJson, htmlToText } from "../util.ts";

interface WikipediaSearchResponse {
	query?: { search?: Array<{ pageid: number; title: string; snippet: string }> };
}

interface WikipediaExtractResponse {
	query?: { pages?: Record<string, { title?: string; extract?: string }> };
}

export function parseWikipediaSearch(data: WikipediaSearchResponse, lang: string): SourceHit[] {
	return (data.query?.search ?? []).map((entry) => ({
		id: `wikipedia:${entry.pageid}`,
		title: entry.title,
		url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(entry.title.replace(/ /g, "_"))}`,
		source: "wikipedia",
		snippet: htmlToText(entry.snippet ?? ""),
	}));
}

export function parseWikipediaExtract(data: WikipediaExtractResponse): string {
	const pages = Object.values(data.query?.pages ?? {});
	return pages.find((page) => page.extract)?.extract ?? "";
}

async function searchWiki(lang: string, query: string, maxResults: number, timeoutMs: number): Promise<SourceHit[]> {
	const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&utf8=1&srlimit=${maxResults}`;
	const data = await fetchJson<WikipediaSearchResponse>(url, {}, timeoutMs);
	return parseWikipediaSearch(data, lang);
}

export function createWikipediaAdapter(): SourceAdapter {
	return {
		name: "wikipedia",
		minIntervalMs: 500,
		search: async (query, maxResults, options) => {
			const hits = await searchWiki(options.lang, query, maxResults, options.timeoutMs);
			if (hits.length === 0 && options.lang !== "en") {
				return searchWiki("en", query, maxResults, options.timeoutMs);
			}
			return hits;
		},
		open: async (hit) => {
			const host = new URL(hit.url).host;
			const url = `https://${host}/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&titles=${encodeURIComponent(hit.title)}`;
			const data = await fetchJson<WikipediaExtractResponse>(url);
			return parseWikipediaExtract(data);
		},
	};
}
