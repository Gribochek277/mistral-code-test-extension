import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { runDeepResearch } from "./lib/pipeline.ts";

export default function (pi: ExtensionAPI) {
	pi.registerCommand("deep-research", {
		description: "Deep research on a topic: search 30+ sources, cross-check facts and generate a self-contained HTML article",
		handler: async (args, ctx) => {
			await runDeepResearch(args.trim(), ctx);
		},
	});
}
