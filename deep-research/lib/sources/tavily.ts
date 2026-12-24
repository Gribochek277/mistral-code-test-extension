import type { SourceAdapter, SourceHit } from "../types.ts";
import { fetchJson } from "../util.ts";

interface TavilyResult {
	title: string;
	url: string;
	content: string;
}

interface TavilyResponse {
	results?: TavilyResult[];
}

export function parseTavilySearch(data: TavilyResponse): SourceHit[] {
	return (data.results ?? []).map((result, index) => ({
		id: `tavily:${result.url || index}`,
		title: result.title,
		url: result.url,
		source: "tavily",
		snippet: result.content,
		content: result.content,
	}));
}

export function createTavilyAdapter(apiKey: string): SourceAdapter {
	return {
		name: "tavily",
		minIntervalMs: 500,
		search: async (query, maxResults, options) => {
			const data = await fetchJson<TavilyResponse>(
				"https://api.tavily.com/search",
				{
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({ api_key: apiKey, query, max_results: maxResults }),
				},
				options.timeoutMs,
			);
			return parseTavilySearch(data);
		},
	};
}
