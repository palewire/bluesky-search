import { getToolPluginMetadata } from "openclaw/plugin-sdk/tool-plugin";
import { describe, expect, it } from "vitest";
import entry from "./index.js";

describe("bluesky-search plugin", () => {
    it("declares its three read-only tools", () => {
        const names = getToolPluginMetadata(entry)?.tools.map((tool) => tool.name);
        expect(names).toEqual(["bsky_search_posts", "bsky_article_posts", "bsky_site_posts"]);
    });
});
