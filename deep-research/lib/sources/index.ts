import type { DeepResearchConfig, SourceAdapter } from "../types.ts";
import { createArxivAdapter } from "./arxiv.ts";
import { createCrossrefAdapter } from "./crossref.ts";
import { createExaAdapter } from "./exa.ts";
import { createHackerNewsAdapter } from "./hackernews.ts";
import { createSemanticScholarAdapter } from "./semanticScholar.ts";
import { createTavilyAdapter } from "./tavily.ts";
import { createWikipediaAdapter } from "./wikipedia.ts";

export function createAdapters(config: DeepResearchConfig): SourceAdapter[] {
	const adapters: SourceAdapter[] = [
		createWikipediaAdapter(),
		createArxivAdapter(),
		createHackerNewsAdapter(),
		createSemanticScholarAdapter(),
		createCrossrefAdapter(),
	];
	if (config.tavilyApiKey) adapters.push(createTavilyAdapter(config.tavilyApiKey));
	if (config.exaApiKey) adapters.push(createExaAdapter(config.exaApiKey));
	return adapters;
}
