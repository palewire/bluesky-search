import { describe, expect, it } from "vitest";
import { resolveCredentials } from "./credentials.js";

describe("resolveCredentials", () => {
    it("prefers the plugin config over the environment", () => {
        const got = resolveCredentials(
            { apiKey: " from-config " },
            { EXAMPLE_API_KEY: "from-env" },
        );
        expect(got).toEqual({ apiKey: "from-config" });
    });

    it("falls back to the environment", () => {
        expect(resolveCredentials(undefined, { EXAMPLE_API_KEY: "from-env" })).toEqual({
            apiKey: "from-env",
        });
    });

    it("names the variable but never a value when the key is missing", () => {
        expect(() => resolveCredentials({}, {})).toThrow(/EXAMPLE_API_KEY/);
    });
});
