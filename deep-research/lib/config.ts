import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { DeepResearchConfig } from "./types.ts";

export const CONFIG_PATH = join(homedir(), ".pi", "agent", "deep-research", "config.json");

export const DEFAULT_CONFIG: DeepResearchConfig = {
	maxSources: 30,
	maxQueries: 8,
	perSourceResults: 5,
	maxFullText: 10,
	requestTimeoutMs: 15000,
	notesPerSourceChars: 1500,
};

export function loadConfig(): DeepResearchConfig {
	try {
		const raw = readFileSync(CONFIG_PATH, "utf8");
		const parsed = JSON.parse(raw) as Partial<DeepResearchConfig>;
		return { ...DEFAULT_CONFIG, ...parsed };
	} catch {
		return { ...DEFAULT_CONFIG };
	}
}
