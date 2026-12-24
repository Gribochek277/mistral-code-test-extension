import type { SourceAdapter, SourceHit } from "../types.ts";
import { fetchJson } from "../util.ts";

interface HnHit {
	objectID: string;
	title: string | null;
	url: string | null;
	created_at: string;
	points: number | null;
	story_text: string | null;
}

interface HnSearchResponse {
	hits?: HnHit[];
}

export function parseHnSearch(data: HnSearchResponse): SourceHit[] {
	return (data.hits ?? [])
		.filter((hit) => hit.title)
		.map((hit) => ({
			id: `hn:${hit.objectID}`,
			title: hit.title as string,
			url: hit.url ?? `https://news.ycombinator.com/item?id=${hit.objectID}`,
			source: "hackernews",
			snippet: [`Points: ${hit.points ?? 0}`, hit.story_text ?? ""].filter(Boolean).join(". "),
			published: hit.created_at.slice(0, 10),
		}));
}

export function createHackerNewsAdapter(): SourceAdapter {
	return {
		name: "hackernews",
		minIntervalMs: 500,
		search: async (query, maxResults, options) => {
			const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=${maxResults}`;
			const data = await fetchJson<HnSearchResponse>(url, {}, options.timeoutMs);
			return parseHnSearch(data);
		},
	};
}
