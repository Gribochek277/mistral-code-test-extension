import type { SourceHit } from "./types.ts";

const NAMED_ENTITIES: Record<string, string> = {
	"&amp;": "&",
	"&lt;": "<",
	"&gt;": ">",
	"&quot;": '"',
	"&#39;": "'",
	"&apos;": "'",
	"&nbsp;": " ",
};

export function decodeEntities(text: string): string {
	return text
		.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (match) => NAMED_ENTITIES[match] ?? match)
		.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
		.replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

export function htmlToText(html: string): string {
	const withoutBlocks = html
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
		.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, "\n")
		.replace(/<[^>]+>/g, " ");
	return decodeEntities(withoutBlocks)
		.split("\n")
		.map((line) => line.replace(/[ \t]+/g, " ").trim())
		.filter((line) => line.length > 0)
		.join("\n")
		.trim();
}

export function escapeHtml(text: string): string {
	return text
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function slugify(text: string): string {
	const slug = text
		.normalize("NFKD")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 60);
	return slug || "deep-research";
}

export function dedupeHits(hits: SourceHit[]): SourceHit[] {
	const seen = new Set<string>();
	const result: SourceHit[] = [];
	for (const hit of hits) {
		const key = hit.url ? hit.url.toLowerCase().replace(/\/$/, "") : hit.id;
		if (seen.has(key)) continue;
		seen.add(key);
		result.push(hit);
	}
	return result;
}

export function tokenize(text: string): string[] {
	return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2);
}

export function scoreHits(hits: SourceHit[], queries: string[]): Array<{ hit: SourceHit; score: number }> {
	const terms = new Set(queries.flatMap((query) => tokenize(query)));
	return hits.map((hit) => {
		const titleTerms = tokenize(hit.title);
		const snippetTerms = new Set(tokenize(hit.snippet));
		let score = 0;
		for (const term of terms) {
			if (titleTerms.includes(term)) score += 3;
			if (snippetTerms.has(term)) score += 1;
		}
		return { hit, score };
	});
}

export class RateLimiter {
	private last = 0;
	private chain: Promise<void> = Promise.resolve();

	constructor(private readonly minIntervalMs: number) {}

	wait(): Promise<void> {
		const run = this.chain.then(async () => {
			const waitMs = Math.max(0, this.minIntervalMs - (Date.now() - this.last));
			if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
			this.last = Date.now();
		});
		this.chain = run.catch(() => {});
		return run;
	}
}

export async function fetchText(url: string, init: RequestInit = {}, timeoutMs = 15000): Promise<string> {
	const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
	if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
	return response.text();
}

export async function fetchJson<T = unknown>(url: string, init: RequestInit = {}, timeoutMs = 15000): Promise<T> {
	return JSON.parse(await fetchText(url, init, timeoutMs)) as T;
}

export async function openGenericUrl(url: string, timeoutMs: number): Promise<string> {
	const text = await fetchText(url, { headers: { "user-agent": "pi-deep-research/0.1 (+https://github.com)" } }, timeoutMs);
	const looksHtml = /<html[\s>]/i.test(text) || /<body[\s>]/i.test(text);
	return (looksHtml ? htmlToText(text) : text).slice(0, 20000);
}

export function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
