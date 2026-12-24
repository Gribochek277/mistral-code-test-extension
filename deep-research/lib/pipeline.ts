import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ExtensionCommandContext } from "@earendil-works/pi-coding-agent";
import { analyzeSources, planResearch, writeArticle } from "./article.ts";
import { CONFIG_PATH, loadConfig } from "./config.ts";
import { renderArticleHtml } from "./html.ts";
import { createAdapters } from "./sources/index.ts";
import { runResearch } from "./research.ts";
import type { ResearchPlan } from "./types.ts";
import { errorMessage, slugify } from "./util.ts";

const STATUS_KEY = "deep-research";

async function askClarifyingQuestions(ctx: ExtensionCommandContext, plan: ResearchPlan): Promise<string[]> {
	if (!plan.needsClarification || !ctx.hasUI || plan.clarifyingQuestions.length === 0) return [];
	const answers: string[] = [];
	for (const question of plan.clarifyingQuestions) {
		const answer = await ctx.ui.input(question, "");
		if (answer?.trim()) answers.push(`${question} ${answer.trim()}`);
	}
	return answers;
}

export async function runDeepResearch(topic: string, ctx: ExtensionCommandContext): Promise<void> {
	if (!topic) {
		ctx.ui.notify("Usage: /deep-research <topic>", "warning");
		return;
	}
	if (!ctx.model) {
		ctx.ui.notify("Deep Research: no active model selected in Pi", "error");
		return;
	}

	const config = loadConfig();
	const status = (text: string | undefined) => ctx.ui.setStatus(STATUS_KEY, text);

	try {
		status("Planning research…");
		const plan = await planResearch(ctx, topic);
		const answers = await askClarifyingQuestions(ctx, plan);
		const fullTopic = answers.length > 0 ? `${topic}\n${answers.join("\n")}` : topic;

		const adapters = createAdapters(config);
		status(`Searching ${Math.min(plan.queries.length, config.maxQueries)} queries · ${adapters.length} sources…`);
		ctx.ui.notify(`Deep research started: ${topic}`, "info");
		const hits = await runResearch(adapters, plan, config);
		if (hits.length === 0) {
			status(undefined);
			ctx.ui.notify("Deep research: no sources found for this topic", "warning");
			return;
		}

		status(`Analyzing ${hits.length} sources…`);
		const analysis = await analyzeSources(ctx, fullTopic, hits, config);

		status("Writing article…");
		const markdown = await writeArticle(ctx, fullTopic, plan.language, hits, analysis);
		const html = renderArticleHtml({
			topic: fullTopic,
			language: plan.language,
			articleMarkdown: markdown,
			sources: hits,
			date: new Date().toISOString().slice(0, 10),
		});

		const outputDir = config.outputDir ?? join(ctx.cwd, "deep-research");
		await mkdir(outputDir, { recursive: true });
		const filePath = join(outputDir, `${slugify(topic)}-${new Date().toISOString().slice(0, 10)}.html`);
		await writeFile(filePath, html, "utf8");

		status(undefined);
		ctx.ui.notify(`Article saved: ${filePath}`, "info");
	} catch (error) {
		status(undefined);
		ctx.ui.notify(`Deep research failed: ${errorMessage(error)}`, "error");
	}
}

export { CONFIG_PATH };
