import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import { completeJson, completeText } from "./llm.ts";
import type { AnalysisResult, DeepResearchConfig, ResearchPlan, SourceConflict, SourceHit } from "./types.ts";

interface PlanResponse {
	language?: string;
	queries?: string[];
	needsClarification?: boolean;
	clarifyingQuestions?: string[];
}

export async function planResearch(ctx: ExtensionContext, topic: string): Promise<ResearchPlan> {
	const system = "You are a research query planner for a deep research engine. Respond with valid JSON only, no markdown.";
	const user = `Topic: ${topic}

Analyze the topic and respond with JSON of this exact shape:
{
  "language": "en",
  "queries": ["..."],
  "needsClarification": false,
  "clarifyingQuestions": ["..."]
}

Fields:
- "language": ISO 639-1 code of the language the topic is written in (for example "en", "ru", "de").
- "queries": 6-8 diverse search queries covering: overview/definition, history, key players and companies, recent developments, challenges and risks, future outlook.
- "needsClarification": true only if the topic is too ambiguous or too broad to research meaningfully.
- "clarifyingQuestions": 1-3 short questions for the user; empty array when needsClarification is false.`;
	const parsed = await completeJson<PlanResponse>(ctx, system, user);
	const queries = (parsed.queries ?? []).map((query) => String(query).trim()).filter(Boolean).slice(0, 8);
	if (queries.length === 0) queries.push(topic);
	return {
		language: typeof parsed.language === "string" && parsed.language ? parsed.language.slice(0, 5) : "en",
		queries,
		needsClarification: parsed.needsClarification === true,
		clarifyingQuestions: (parsed.clarifyingQuestions ?? []).map((question) => String(question)).slice(0, 3),
	};
}

export async function analyzeSources(
	ctx: ExtensionContext,
	topic: string,
	hits: SourceHit[],
	config: DeepResearchConfig,
): Promise<AnalysisResult> {
	const notes = hits
		.map((hit, index) => {
			const text = (hit.content ?? hit.snippet).slice(0, config.notesPerSourceChars);
			return `[${index + 1}] ${hit.title} (${hit.source})\n${text}`;
		})
		.join("\n\n");
	const system = "You are a fact-checking research analyst. You respond with valid JSON only, no markdown.";
	const user = `Topic: ${topic}

Sources:
${notes}

Task: analyze these sources and respond with JSON of this exact shape:
{
  "keyPoints": ["..."],
  "conflicts": [{ "topic": "...", "description": "...", "sources": [1, 2] }]
}

Rules:
- "keyPoints": 5-10 main factual findings, each grounded in the provided sources. Never invent facts.
- "conflicts": claims where sources contradict each other. Describe the disagreement and list the contradicting source numbers. Empty array if sources agree.
- JSON only.`;
	const parsed = await completeJson<{ keyPoints?: string[]; conflicts?: SourceConflict[] }>(ctx, system, user);
	return {
		keyPoints: (parsed.keyPoints ?? []).map((point) => String(point)),
		conflicts: (parsed.conflicts ?? []).map((conflict) => ({
			topic: String(conflict.topic ?? ""),
			description: String(conflict.description ?? ""),
			sources: (conflict.sources ?? [])
				.map((number) => Number(number))
				.filter((number) => number >= 1 && number <= hits.length),
		})),
	};
}

const LANGUAGE_NAMES: Record<string, string> = {
	en: "English",
	ru: "Russian",
	uk: "Ukrainian",
	de: "German",
	fr: "French",
	es: "Spanish",
	it: "Italian",
	pt: "Portuguese",
	pl: "Polish",
	zh: "Chinese",
	ja: "Japanese",
};

export async function writeArticle(
	ctx: ExtensionContext,
	topic: string,
	language: string,
	hits: SourceHit[],
	analysis: AnalysisResult,
): Promise<string> {
	const sourceList = hits.map((hit, index) => `[${index + 1}] ${hit.title} — ${hit.source}: ${hit.url}`).join("\n");
	const keyPoints = analysis.keyPoints.map((point, index) => `${index + 1}. ${point}`).join("\n");
	const conflicts =
		analysis.conflicts
			.map((conflict) => `- ${conflict.topic}: ${conflict.description}`)
			.join("\n") || "None";
	const languageName = LANGUAGE_NAMES[language] ?? `the language with ISO code '${language}'`;
	const system = "You are an expert technical writer. You write well-structured, factual articles in GitHub-flavored markdown.";
	const user = `Topic: ${topic}

Sources (numbered; cite them inline as [n]):
${sourceList}

Key findings to cover:
${keyPoints}

Contradictions between sources to mention:
${conflicts}

Write an article in ${languageName} with this structure:
- One # title line
- An intro paragraph
- Several ## sections, with ### subsections where useful
- A section discussing the contradictions and open questions when contradictions are listed above

Requirements:
- 600-900 words, factual tone, every important claim cited inline with [n]
- Do NOT write a Sources section; the extension appends it automatically
- Output markdown only, no code fences`;
	return completeText(ctx, system, user);
}
