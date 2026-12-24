import type { AssistantMessage, Context } from "@earendil-works/pi-ai";
import type { ExtensionContext } from "@earendil-works/pi-coding-agent";

function extractText(message: AssistantMessage): string {
	if (message.errorMessage) throw new Error(`Model error: ${message.errorMessage}`);
	const text = message.content
		.filter((block) => block.type === "text")
		.map((block) => block.text)
		.join("\n")
		.trim();
	if (!text) throw new Error("Model returned an empty response");
	return text;
}

export async function completeText(ctx: ExtensionContext, systemPrompt: string, userPrompt: string): Promise<string> {
	if (!ctx.model) throw new Error("No active model selected in Pi");
	const context: Context = {
		systemPrompt,
		messages: [{ role: "user", content: userPrompt, timestamp: Date.now() }],
	};
	const message = await ctx.modelRegistry.complete(ctx.model, context);
	return extractText(message);
}

export async function completeJson<T>(ctx: ExtensionContext, systemPrompt: string, userPrompt: string): Promise<T> {
	const raw = await completeText(ctx, systemPrompt, userPrompt);
	const cleaned = raw.replace(/```(?:json)?/gi, "").trim();
	const start = cleaned.search(/[[{]/);
	const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
	if (start === -1 || end === -1 || end < start) {
		throw new Error(`Model did not return JSON: ${raw.slice(0, 200)}`);
	}
	return JSON.parse(cleaned.slice(start, end + 1)) as T;
}
