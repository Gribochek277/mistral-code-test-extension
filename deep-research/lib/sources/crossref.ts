import type { SourceAdapter, SourceHit } from "../types.ts";
import { fetchJson, htmlToText } from "../util.ts";

interface CrossrefItem {
	DOI: string;
	title?: string[];
	abstract?: string;
	URL?: string;
	published?: { "date-parts"?: number[][] };
}

interface CrossrefResponse {
	message?: { items?: CrossrefItem[] };
}

export function parseCrossrefSearch(data: CrossrefResponse): SourceHit[] {
	return (data.message?.items ?? []).map((item) => {
		const dateParts = item.published?.["date-parts"]?.[0];
		return {
			id: `crossref:${item.DOI}`,
			title: item.title?.[0] ?? item.DOI,
			url: item.URL ?? `https://doi.org/${item.DOI}`,
			source: "crossref",
			snippet: item.abstract ? htmlToText(item.abstract) : "",
			published: dateParts ? dateParts.join("-") : undefined,
		};
	});
}

export function createCrossrefAdapter(): SourceAdapter {
	return {
		name: "crossref",
		minIntervalMs: 500,
		search: async (query, maxResults, options) => {
			const select = "DOI,title,abstract,URL,published";
			const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${maxResults}&select=${select}`;
			const data = await fetchJson<CrossrefResponse>(url, {}, options.timeoutMs);
			return parseCrossrefSearch(data);
		},
	};
}
