import { afterEach, describe, expect, it, vi } from "vitest";
import { ExampleClient, ExampleError } from "./example-client.js";

const SECRET = "made-up-secret-key"; // pragma: allowlist secret
const credentials = { apiKey: SECRET };

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status });
}

describe("ExampleClient.lookup", () => {
    it("returns the item and sends the key in a header, not the address", async () => {
        let seenUrl = "";
        let seenHeaders: HeadersInit | undefined;
        const client = new ExampleClient(async (input, init) => {
            seenUrl = input;
            seenHeaders = init?.headers;
            return jsonResponse({ id: "abc", name: "Widget", extra: 1 });
        });
        await expect(client.lookup(credentials, "abc")).resolves.toEqual({
            id: "abc",
            name: "Widget",
        });
        expect(seenUrl).toBe("https://api.example.com/v1/items/abc");
        expect(seenUrl).not.toContain(SECRET);
        expect(seenHeaders).toMatchObject({ "X-API-Key": SECRET });
    });

    it("rejects a bad id before any request", async () => {
        const client = new ExampleClient(async () => {
            throw new Error("should not be called");
        });
        await expect(client.lookup(credentials, "../etc")).rejects.toThrow(ExampleError);
    });

    it("turns a refusal into a plain error without the key", async () => {
        const client = new ExampleClient(async () => jsonResponse({}, 401));
        const error = await client.lookup(credentials, "abc").catch((e: Error) => e);
        expect(error).toBeInstanceOf(ExampleError);
        expect((error as Error).message).not.toContain(SECRET);
    });

    it("reports other HTTP failures, network failures and bad bodies", async () => {
        await expect(
            new ExampleClient(async () => jsonResponse({}, 500)).lookup(credentials, "a"),
        ).rejects.toThrow(/HTTP 500/);
        await expect(
            new ExampleClient(async () => {
                throw new Error(`boom ${SECRET}`);
            }).lookup(credentials, "a"),
        ).rejects.toThrow(/failed before/);
        await expect(
            new ExampleClient(async () => new Response("nope")).lookup(credentials, "a"),
        ).rejects.toThrow(/not JSON/);
        await expect(
            new ExampleClient(async () => jsonResponse({ id: 1 })).lookup(credentials, "a"),
        ).rejects.toThrow(/missing/);
    });
});

describe("ExampleClient default fetch", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("uses the global fetch when none is injected", async () => {
        const stub = vi.fn(async () => jsonResponse({ id: "abc", name: "Widget" }));
        vi.stubGlobal("fetch", stub);
        await new ExampleClient().lookup(credentials, "abc");
        expect(stub).toHaveBeenCalledOnce();
    });
});
