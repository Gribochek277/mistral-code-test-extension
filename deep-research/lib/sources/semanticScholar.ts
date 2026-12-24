import type { SourceAdapter, SourceHit } from "../types.ts";
import { fetchJson } from "../util.ts";

interface S2Paper {
	paperId: string;
	title: string;
	abstract: string | null;
	year: number | null;
	url: string | null;
}

interface S2SearchResponse {
	data?: S2Paper[];
}

export function parseSemanticScholarSearch(data: S2SearchResponse): SourceHit[] {
	return (data.data ?? []).map((paper) => ({
		id: `semanticscholar:${paper.paperId}`,
		title: paper.title,
		url: paper.url ?? `https://www.semanticscholar.org/paper/${paper.paperId}`,
		source: "semanticscholar",
		snippet: paper.abstract ?? (paper.year ? `Year: ${paper.year}` : ""),
		published: paper.year ? String(paper.year) : undefined,
	}));
}

export function createSemanticScholarAdapter(): SourceAdapter {
	return {
		name: "semanticscholar",
		minIntervalMs: 1000,
		search: async (query, maxResults, options) => {
			const fields = "title,abstract,year,url,externalIds";
			const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${maxResults}&fields=${fields}`;
			const data = await fetchJson<S2SearchResponse>(url, {}, options.timeoutMs);
			return parseSemanticScholarSearch(data);
		},
	};
}
