import { defineToolPlugin } from "openclaw/plugin-sdk/tool-plugin";
import { Type } from "typebox";
import {
    BlueskySearchClient,
    HARD_SEARCH_RESULTS,
    HARD_SWEEP_POSTS,
    MAX_ITEMS,
    SORTS,
} from "./bluesky-search-client.js";

const client = new BlueskySearchClient();

const since = Type.Optional(
    Type.String({
        description: "Only posts indexed on or after this ISO 8601 date or time, in UTC.",
    }),
);

export default defineToolPlugin({
    id: "bluesky-search",
    name: "Bluesky Search",
    description:
        "Search Bluesky posts, find who shared an article, and sweep a site for links to it.",
    // contracts.tools lets OpenClaw load the plugin only when one of its tools is needed.
    activation: { onStartup: false },
    tools: (tool) => [
        tool({
            name: "bsky_search_posts",
            label: "Bluesky search",
            description:
                "Search Bluesky posts by words, author, site, hashtag, language or dates, with likes, reposts, replies and quotes. Read-only; needs no account or key.",
            parameters: Type.Object(
                {
                    query: Type.Optional(Type.String({ description: "Words to search for." })),
                    author: Type.Optional(
                        Type.String({ description: "Only posts by this handle or DID." }),
                    ),
                    domain: Type.Optional(
                        Type.String({
                            description: "Only posts linking to this site, such as example.org.",
                        }),
                    ),
                    url: Type.Optional(
                        Type.String({ description: "Only posts linking to this address." }),
                    ),
                    tag: Type.Optional(Type.String({ description: "A hashtag, without the #." })),
                    mentions: Type.Optional(
                        Type.String({ description: "Only posts mentioning this handle." }),
                    ),
                    lang: Type.Optional(Type.String({ description: "Language code, such as en." })),
                    sort: Type.Optional(
                        Type.Unsafe<(typeof SORTS)[number]>({
                            type: "string",
                            enum: [...SORTS],
                            description:
                                "latest (default, newest first, can page deep) or top (best matches, one page).",
                        }),
                    ),
                    since,
                    until: Type.Optional(
                        Type.String({
                            description: "Only posts indexed before this ISO 8601 date or time.",
                        }),
                    ),
                    max_results: Type.Optional(
                        Type.Integer({
                            minimum: 1,
                            maximum: HARD_SEARCH_RESULTS,
                            description: "Most posts to return. Default 30.",
                        }),
                    ),
                },
                { additionalProperties: false },
            ),
            execute: async (params, _config, context) =>
                client.search(
                    {
                        query: params.query,
                        author: params.author,
                        domain: params.domain,
                        url: params.url,
                        tag: params.tag,
                        mentions: params.mentions,
                        lang: params.lang,
                        sort: params.sort,
                        since: params.since,
                        until: params.until,
                        maxResults: params.max_results,
                    },
                    context.signal,
                ),
        }),
        tool({
            name: "bsky_article_posts",
            label: "Bluesky article posts",
            description:
                "Find Bluesky posts that link to exact articles, with likes, reposts, replies and quotes. Ignores http vs https, www, tracking parameters and trailing slashes. An error for one address is not zero posts.",
            parameters: Type.Object(
                {
                    urls: Type.Array(Type.String(), {
                        minItems: 1,
                        maxItems: MAX_ITEMS,
                        description: "Article addresses to look up.",
                    }),
                    since,
                    max_posts: Type.Optional(
                        Type.Integer({
                            minimum: 1,
                            maximum: HARD_SWEEP_POSTS,
                            description: "Most posts to return for each address. Default 200.",
                        }),
                    ),
                },
                { additionalProperties: false },
            ),
            execute: async (params, _config, context) =>
                client.findManyArticlePosts(
                    params.urls,
                    { since: params.since, maxPosts: params.max_posts },
                    context.signal,
                ),
        }),
        tool({
            name: "bsky_site_posts",
            label: "Bluesky site sweep",
            description:
                "Find Bluesky posts that link anywhere on a site and also contain a query word, since a date. For discovery: it misses posts whose text has none of the words, so pair it with bsky_article_posts for known articles.",
            parameters: Type.Object(
                {
                    domain: Type.String({
                        description: "Site name such as example.org, with no scheme or path.",
                    }),
                    queries: Type.Optional(
                        Type.Array(Type.String(), {
                            maxItems: MAX_ITEMS,
                            description:
                                "Words to search for alongside the site. Give real words: without them only the newest 100 posts are read.",
                        }),
                    ),
                    since,
                    max_posts: Type.Optional(
                        Type.Integer({
                            minimum: 1,
                            maximum: HARD_SWEEP_POSTS,
                            description: "Most posts to return across all queries. Default 200.",
                        }),
                    ),
                },
                { additionalProperties: false },
            ),
            execute: async (params, _config, context) =>
                client.sweepSite(
                    params.domain,
                    {
                        queries: params.queries,
                        since: params.since,
                        maxPosts: params.max_posts,
                    },
                    context.signal,
                ),
        }),
    ],
});
