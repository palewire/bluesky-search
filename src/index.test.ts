import { getToolPluginMetadata } from "openclaw/plugin-sdk/tool-plugin";
import { describe, expect, it } from "vitest";
import entry from "./index.js";

describe("example-plugin", () => {
    it("declares its read-only tool", () => {
        const names = getToolPluginMetadata(entry)?.tools.map((tool) => tool.name);
        expect(names).toEqual(["example_lookup"]);
    });
});
