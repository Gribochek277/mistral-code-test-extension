import type { SourceAdapter, SourceHit } from "../types.ts";
import { fetchJson } from "../util.ts";

interface ExaResult {
	title: string;
	url: string;
	text?: string;
}

interface ExaResponse {
	results?: ExaResult[];
}

export function parseExaSearch(data: ExaResponse): SourceHit[] {
	return (data.results ?? []).map((result, index) => ({
		id: `exa:${result.url || index}`,
		title: result.title,
		url: result.url,
		source: "exa",
		snippet: (result.text ?? "").slice(0, 1000),
		content: result.text,
	}));
}

export function createExaAdapter(apiKey: string): SourceAdapter {
	return {
		name: "exa",
		minIntervalMs: 500,
		search: async (query, maxResults, options) => {
			const data = await fetchJson<ExaResponse>(
				"https://api.exa.ai/search",
				{
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						api_key: apiKey,
						query,
						numResults: maxResults,
						contents: { text: true },
					}),
				},
				options.timeoutMs,
			);
			return parseExaSearch(data);
		},
	};
}
