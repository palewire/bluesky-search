import { afterEach, describe, expect, it, vi } from "vitest";
import {
    BadRequestError,
    BlueskySearchClient,
    SearchFailedError,
    normalizeUrl,
    toEpoch,
} from "./bluesky-search-client.js";

const ARTICLE = "https://www.example.org/news/some-story-2026-01-01/";

type Reply = Response | Error;

function json(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status });
}

function raw(key: string, extra: Json = {}, record: Json = {}): Json {
    return {
        uri: `at://did:plc:abc/app.bsky.feed.post/${key}`,
        author: { handle: "ann.example.com", displayName: "Ann" },
        record: { text: "Look at this", createdAt: "2026-01-01T11:00:00Z", ...record },
        indexedAt: "2026-01-01T12:00:00Z",
        likeCount: 3,
        repostCount: 2,
        replyCount: 1,
        quoteCount: 0,
        ...extra,
    };
}

type Json = Record<string, unknown>;

const withCard = (uri: string): Json => ({ embed: { external: { uri } } });

function page(posts: unknown[], cursor?: string) {
    return { posts, ...(cursor ? { cursor } : {}) };
}

/** A client whose network returns queued replies in order and records each address. */
function clientWith(...replies: Reply[]) {
    const queue = [...replies];
    const addresses: string[] = [];
    const sleep = vi.fn(async () => {});
    const fetch = vi.fn(async (input: string) => {
        addresses.push(input);
        const next = queue.shift();
        if (next === undefined) {
            throw new Error("unexpected extra request");
        }
        if (next instanceof Error) {
            throw next;
        }
        return next;
    });
    return { client: new BlueskySearchClient({ fetch, sleep }), addresses, sleep, fetch };
}

const params = (address: string) => Object.fromEntries(new URL(address).searchParams);

describe("helpers", () => {
    it("treats address variants as equal", () => {
        const base = normalizeUrl(ARTICLE);
        for (const variant of [
            "http://example.org/news/some-story-2026-01-01",
            "https://EXAMPLE.org/news/some-story-2026-01-01/?utm_source=x",
            "https://www.example.org/news/some-story-2026-01-01#top",
            "  https://example.org/news/some-story-2026-01-01/  ",
        ]) {
            expect(normalizeUrl(variant)).toBe(base);
        }
        expect(normalizeUrl("https://example.org/news/Some-Story")).not.toBe(base);
    });

    it("rejects what is not a web link", () => {
        for (const bad of ["", "example.org/a", "ftp://example.org/a", "a b"]) {
            expect(() => normalizeUrl(bad)).toThrow(BadRequestError);
        }
    });

    it("reads dates and times as UTC", () => {
        expect(toEpoch("2026-12-21")).toBe(Date.UTC(2026, 11, 21));
        expect(toEpoch("2026-12-21T00:00:00Z")).toBe(Date.UTC(2026, 11, 21));
        expect(toEpoch("2026-12-21T00:00:00")).toBe(Date.UTC(2026, 11, 21));
        expect(toEpoch("2026-12-21T01:00:00+01:00")).toBe(Date.UTC(2026, 11, 21));
        for (const bad of ["", "yesterday", "12/21/2026"]) {
            expect(() => toEpoch(bad)).toThrow(BadRequestError);
        }
    });
});

describe("findArticlePosts", () => {
    it("sends https and no scheme variants, and confirms the link", async () => {
        const { client, addresses } = clientWith(
            json(
                page([
                    raw("a", {}, withCard("https://example.org/news/some-story-2026-01-01?utm=1")),
                    raw("b", {}, withCard("https://example.org/news/other-story")),
                ]),
            ),
        );
        const result = await client.findArticlePosts(
            "http://www.example.org/news/some-story-2026-01-01/?utm_source=x",
        );
        expect(params(addresses[0] as string)).toMatchObject({
            q: "*",
            url: "https://www.example.org/news/some-story-2026-01-01/?utm_source=x",
            sort: "latest",
            limit: "100",
        });
        expect(result.posts.map((p) => p.linkConfirmed)).toEqual([true, false]);
        expect(result.unconfirmed).toBe(1);
        expect(result.moreResults).toBe(false);
        expect(result.posts[0]).toMatchObject({
            handle: "ann.example.com",
            displayName: "Ann",
            postUrl: "https://bsky.app/profile/ann.example.com/post/a",
            likes: 3,
            reposts: 2,
            replies: 1,
            quotes: 0,
            isReply: false,
        });
    });

    it("reads links from the card, a media card and link text, without duplicates", async () => {
        const record = {
            embed: { media: { external: { uri: "https://example.org/a" } } },
            facets: [
                { features: [{ uri: "https://example.org/a" }, { uri: "https://example.org/b" }] },
                { features: [{ $type: "mention" }] },
            ],
            reply: { parent: {} },
        };
        const { client } = clientWith(json(page([raw("a", {}, record)])));
        const result = await client.findArticlePosts("https://example.org/a");
        expect(result.posts[0]?.links).toEqual(["https://example.org/a", "https://example.org/b"]);
        expect(result.posts[0]?.isReply).toBe(true);
    });

    it("follows the cursor until it ends", async () => {
        const { client, addresses } = clientWith(
            json(page([raw("a", {}, withCard(ARTICLE))], "c1")),
            json(page([raw("b", {}, withCard(ARTICLE))])),
        );
        const result = await client.findArticlePosts(ARTICLE);
        expect(result.posts).toHaveLength(2);
        expect(params(addresses[1] as string).cursor).toBe("c1");
    });

    it("stops at the since cutoff and at the post limit, and says if there was more", async () => {
        const old = raw("old", {}, withCard(ARTICLE));
        old.indexedAt = "2025-12-01T00:00:00Z";
        const cut = clientWith(json(page([raw("new", {}, withCard(ARTICLE)), old], "c1")));
        const since = await cut.client.findArticlePosts(ARTICLE, { since: "2026-01-01" });
        expect(since.posts.map((p) => p.postUrl)).toEqual([
            "https://bsky.app/profile/ann.example.com/post/new",
        ]);
        expect(since.moreResults).toBe(false);

        const full = clientWith(
            json(page([raw("a", {}, withCard(ARTICLE)), raw("b", {}, withCard(ARTICLE))], "c1")),
        );
        const limited = await full.client.findArticlePosts(ARTICLE, { maxPosts: 1 });
        expect(limited.posts).toHaveLength(1);
        expect(limited.moreResults).toBe(true);
    });

    it("flags more results when the limit stops it partway down a short page", async () => {
        const { client } = clientWith(
            json(
                page([
                    raw("a", {}, withCard(ARTICLE)),
                    raw("b", {}, withCard(ARTICLE)),
                    raw("c", {}, withCard(ARTICLE)),
                ]),
            ),
        );
        const result = await client.findArticlePosts(ARTICLE, { maxPosts: 2 });
        expect(result.posts).toHaveLength(2);
        expect(result.moreResults).toBe(true);
        const exact = clientWith(
            json(page([raw("a", {}, withCard(ARTICLE)), raw("b", {}, withCard(ARTICLE))])),
        );
        expect((await exact.client.findArticlePosts(ARTICLE, { maxPosts: 2 })).moreResults).toBe(
            false,
        );
    });

    it("returns an empty list, not an error, when no one linked it", async () => {
        const { client } = clientWith(json(page([])));
        await expect(client.findArticlePosts(ARTICLE)).resolves.toMatchObject({
            posts: [],
            moreResults: false,
        });
    });

    it("rejects bad input before any request", async () => {
        const { client, fetch } = clientWith();
        await expect(client.findArticlePosts("nope")).rejects.toThrow(BadRequestError);
        await expect(client.findArticlePosts(ARTICLE, { since: "soon" })).rejects.toThrow(
            BadRequestError,
        );
        await expect(client.findArticlePosts(ARTICLE, { maxPosts: 0 })).rejects.toThrow(
            "whole number",
        );
        expect(fetch).not.toHaveBeenCalled();
    });
});

describe("failures", () => {
    it("retries once on a rate limit, a server error and a network failure", async () => {
        for (const first of [json({}, 429), json({}, 503), new Error("offline")]) {
            const { client, sleep } = clientWith(first, json(page([])));
            await expect(client.findArticlePosts(ARTICLE)).resolves.toMatchObject({ posts: [] });
            expect(sleep).toHaveBeenCalledTimes(1);
        }
    });

    it("reports a second failure instead of an empty list", async () => {
        const down = clientWith(json({}, 503), json({}, 503));
        await expect(down.client.findArticlePosts(ARTICLE)).rejects.toThrow("HTTP 503");
        const offline = clientWith(new Error("a"), new Error("b"));
        await expect(offline.client.findArticlePosts(ARTICLE)).rejects.toThrow("reached");
        const refused = clientWith(json({}, 403));
        await expect(refused.client.findArticlePosts(ARTICLE)).rejects.toThrow("HTTP 403");
    });

    it("reports bad bodies", async () => {
        const text = clientWith(new Response("<html>", { status: 200 }));
        await expect(text.client.findArticlePosts(ARTICLE)).rejects.toThrow("other than JSON");
        const shape = clientWith(json({ message: "nope" }));
        await expect(shape.client.findArticlePosts(ARTICLE)).rejects.toThrow("unexpected");
        const list = clientWith(json([1]));
        await expect(list.client.findArticlePosts(ARTICLE)).rejects.toThrow(SearchFailedError);
    });

    it("lets the host abort", async () => {
        const controller = new AbortController();
        const fetch = vi.fn(async () => {
            controller.abort(new Error("stop"));
            throw new Error("aborted");
        });
        const client = new BlueskySearchClient({ fetch, sleep: async () => {} });
        await expect(client.findArticlePosts(ARTICLE, {}, controller.signal)).rejects.toThrow(
            "stop",
        );
    });
});

describe("findManyArticlePosts", () => {
    it("keeps going after one address fails, and marks it as an error", async () => {
        const { client } = clientWith(json({}, 500), json({}, 500), json(page([])));
        const results = await client.findManyArticlePosts([
            "https://example.org/a",
            "not a link",
            "https://example.org/b",
        ]);
        expect(results).toEqual([
            { url: "https://example.org/a", error: "Search returned HTTP 500" },
            { url: "not a link", error: "Expected an absolute http or https link" },
            expect.objectContaining({ url: "https://example.org/b", posts: [] }),
        ]);
    });

    it("refuses an empty or oversized list, and rethrows an abort", async () => {
        const { client } = clientWith();
        await expect(client.findManyArticlePosts([])).rejects.toThrow("1 to 50");
        await expect(client.findManyArticlePosts(Array(51).fill(ARTICLE))).rejects.toThrow(
            "1 to 50",
        );
        const controller = new AbortController();
        const aborting = new BlueskySearchClient({
            fetch: async () => {
                controller.abort(new Error("stop"));
                throw new Error("aborted");
            },
            sleep: async () => {},
        });
        await expect(
            aborting.findManyArticlePosts([ARTICLE], {}, controller.signal),
        ).rejects.toThrow("stop");
    });
});

describe("sweepSite", () => {
    it("searches each query by domain, merges and sorts newest first", async () => {
        const first = raw("a");
        first.indexedAt = "2026-01-01T10:00:00Z";
        const second = raw("b");
        second.indexedAt = "2026-01-01T13:00:00Z";
        const dup = raw("a");
        dup.indexedAt = "2026-01-01T10:00:00Z";
        const { client, addresses } = clientWith(json(page([first])), json(page([second, dup])));
        const result = await client.sweepSite("Example.org", { queries: ["heat", "storms"] });
        expect(params(addresses[0] as string)).toMatchObject({ q: "heat", domain: "example.org" });
        expect(params(addresses[1] as string).q).toBe("storms");
        expect(result.posts.map((p) => p.postUrl.split("/").pop())).toEqual(["b", "a"]);
        expect(result.queries).toEqual(["heat", "storms"]);
    });

    it("pages back with until, never with a cursor", async () => {
        const full = (stamp: string, n: number) =>
            Array.from({ length: 100 }, (_, i) => {
                const post = raw(`${n}-${i}`);
                post.indexedAt = stamp;
                return post;
            });
        const { client, addresses } = clientWith(
            json(page(full("2026-01-03T00:00:00Z", 1), "ignored")),
            json(page([raw("end")])),
        );
        const result = await client.sweepSite("example.org", { queries: ["heat"] });
        expect(params(addresses[1] as string)).toMatchObject({ until: "2026-01-03T00:00:00Z" });
        expect(params(addresses[1] as string).cursor).toBeUndefined();
        expect(result.posts).toHaveLength(101);
        expect(result.moreResults).toBe(false);
    });

    it("reads one page only for the match-everything query", async () => {
        const many = Array.from({ length: 100 }, (_, i) => raw(`p${i}`));
        const { client, fetch } = clientWith(json(page(many)));
        const result = await client.sweepSite("example.org");
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(result.queries).toEqual(["*"]);
        expect(result.moreResults).toBe(true);
    });

    it("stops at the cutoff and respects the post limit", async () => {
        const old = raw("old");
        old.indexedAt = "2025-01-01T00:00:00Z";
        const cut = clientWith(json(page([raw("new"), old])));
        const swept = await cut.client.sweepSite("example.org", {
            queries: ["x"],
            since: "2026-01-01",
        });
        expect(swept.posts).toHaveLength(1);

        const full = clientWith(json(page([raw("a"), raw("b")], "c")));
        const limited = await full.client.sweepSite("example.org", {
            queries: ["x"],
            maxPosts: 1,
        });
        expect(limited.posts).toHaveLength(1);
        expect(limited.moreResults).toBe(true);
    });

    it("stops when a page adds nothing new or has no dates", async () => {
        const same = Array.from({ length: 100 }, () => raw("same"));
        const stuck = clientWith(json(page(same)), json(page(same)));
        await expect(
            stuck.client.sweepSite("example.org", { queries: ["x"] }),
        ).resolves.toMatchObject({
            moreResults: false,
        });
        const undated = Array.from({ length: 100 }, (_, i) => {
            const post = raw(`u${i}`);
            delete post.indexedAt;
            return post;
        });
        const none = clientWith(json(page(undated)));
        await expect(
            none.client.sweepSite("example.org", { queries: ["x"] }),
        ).resolves.toMatchObject({
            moreResults: false,
        });
    });

    it("rejects a bad domain or query list", async () => {
        const { client } = clientWith();
        for (const bad of ["example", "https://example.org/a", "a b.org", ""]) {
            await expect(client.sweepSite(bad)).rejects.toThrow("example.org");
        }
        await expect(client.sweepSite("example.org", { queries: [" "] })).rejects.toThrow(
            "non-empty",
        );
        await expect(
            client.sweepSite("example.org", { queries: Array(51).fill("x") }),
        ).rejects.toThrow("non-empty");
    });
});

describe("search", () => {
    it("needs words or a filter", async () => {
        const { client } = clientWith();
        await expect(client.search({})).rejects.toThrow("Give some words");
        await expect(client.search({ query: "  " })).rejects.toThrow("Give some words");
    });

    it("passes the filters and cleans handles and tags", async () => {
        const { client, addresses } = clientWith(json(page([raw("a")])));
        await client.search({
            query: "heat",
            author: "@ann.example.com",
            tag: "#climate",
            mentions: "@bob.example.com",
            lang: "en",
            until: "2026-02-01",
            url: "http://example.org/a",
            maxResults: 5,
        });
        expect(params(addresses[0] as string)).toMatchObject({
            q: "heat",
            author: "ann.example.com",
            tag: "climate",
            mentions: "bob.example.com",
            lang: "en",
            until: "2026-02-01T00:00:00.000Z",
            url: "https://example.org/a",
            sort: "latest",
        });
    });

    it("uses the match-everything query when only a filter is given", async () => {
        const { client, addresses } = clientWith(json(page([])));
        await client.search({ author: "ann.example.com" });
        expect(params(addresses[0] as string).q).toBe("*");
    });

    it("pages a word search by cursor and stops at the limit", async () => {
        const { client } = clientWith(
            json(page([raw("a"), raw("b")], "c1")),
            json(page([raw("c")])),
        );
        const result = await client.search({ query: "heat", maxResults: 3 });
        expect(result.posts).toHaveLength(3);
        expect(result.moreResults).toBe(false);
    });

    it("pages a site search by time", async () => {
        const { client, addresses } = clientWith(json(page([raw("a")])));
        await client.search({ domain: "example.org", query: "heat" });
        expect(params(addresses[0] as string).domain).toBe("example.org");
    });

    it("returns one page of best matches for sort top, and passes since to the search", async () => {
        const { client, addresses } = clientWith(json(page([raw("a")], "next")));
        const result = await client.search({
            query: "heat",
            sort: "top",
            since: "2026-01-01",
            maxResults: 500,
        });
        expect(params(addresses[0] as string)).toMatchObject({
            sort: "top",
            limit: "100",
            since: "2026-01-01T00:00:00.000Z",
        });
        expect(result.moreResults).toBe(true);
    });

    it("rejects a bad address, date or domain", async () => {
        const { client } = clientWith();
        await expect(client.search({ url: "nope" })).rejects.toThrow(BadRequestError);
        await expect(client.search({ query: "x", since: "soon" })).rejects.toThrow(BadRequestError);
        await expect(client.search({ domain: "example" })).rejects.toThrow(BadRequestError);
    });
});

describe("default network", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("uses the global fetch and a real timer when none is injected", async () => {
        const stub = vi.fn(async () => json(page([])));
        vi.stubGlobal("fetch", stub);
        await new BlueskySearchClient().findArticlePosts(ARTICLE);
        expect(stub).toHaveBeenCalledOnce();

        vi.useFakeTimers();
        const failing = vi.fn(async () => {
            throw new Error("offline");
        });
        vi.stubGlobal("fetch", failing);
        const pending = new BlueskySearchClient().findArticlePosts(ARTICLE);
        const settled = pending.catch((error: Error) => error);
        await vi.advanceTimersByTimeAsync(5000);
        expect(await settled).toBeInstanceOf(SearchFailedError);
        vi.useRealTimers();
    });
});
