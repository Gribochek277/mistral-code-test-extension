import type { DeepResearchConfig, ResearchPlan, SourceAdapter, SourceHit } from "./types.ts";
import { dedupeHits, openGenericUrl, RateLimiter, scoreHits } from "./util.ts";

export async function runResearch(
	adapters: SourceAdapter[],
	plan: ResearchPlan,
	config: DeepResearchConfig,
): Promise<SourceHit[]> {
	const limiters = new Map(adapters.map((adapter) => [adapter.name, new RateLimiter(adapter.minIntervalMs)]));
	const collected: SourceHit[] = [];

	for (const query of plan.queries.slice(0, config.maxQueries)) {
		const settled = await Promise.allSettled(
			adapters.map(async (adapter) => {
				await limiters.get(adapter.name)?.wait();
				return adapter.search(query, config.perSourceResults, {
					lang: plan.language,
					timeoutMs: config.requestTimeoutMs,
				});
			}),
		);
		for (const result of settled) {
			if (result.status === "fulfilled") collected.push(...result.value);
		}
	}

	const unique = dedupeHits(collected);
	const top = scoreHits(unique, plan.queries)
		.sort((a, b) => b.score - a.score)
		.slice(0, config.maxSources)
		.map((entry) => entry.hit);

	await Promise.allSettled(
		top.slice(0, config.maxFullText).map(async (hit) => {
			if (hit.content) return;
			try {
				const adapter = adapters.find((candidate) => candidate.name === hit.source);
				hit.content = adapter?.open
					? await adapter.open(hit)
					: await openGenericUrl(hit.url, config.requestTimeoutMs);
			} catch {
				return;
			}
		}),
	);

	return top;
}
