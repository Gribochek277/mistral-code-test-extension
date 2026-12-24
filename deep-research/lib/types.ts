export interface SourceHit {
	id: string;
	title: string;
	url: string;
	source: string;
	snippet: string;
	content?: string;
	published?: string;
}

export interface SearchOptions {
	lang: string;
	timeoutMs: number;
}

export interface SourceAdapter {
	name: string;
	minIntervalMs: number;
	search(query: string, maxResults: number, options: SearchOptions): Promise<SourceHit[]>;
	open?(hit: SourceHit): Promise<string>;
}

export interface DeepResearchConfig {
	tavilyApiKey?: string;
	exaApiKey?: string;
	maxSources: number;
	maxQueries: number;
	perSourceResults: number;
	maxFullText: number;
	requestTimeoutMs: number;
	notesPerSourceChars: number;
	outputDir?: string;
}

export interface ResearchPlan {
	language: string;
	queries: string[];
	needsClarification: boolean;
	clarifyingQuestions: string[];
}

export interface SourceConflict {
	topic: string;
	description: string;
	sources: number[];
}

export interface AnalysisResult {
	keyPoints: string[];
	conflicts: SourceConflict[];
}
