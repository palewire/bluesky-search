# bluesky-search

An [OpenClaw](https://openclaw.ai) plugin, with a bundled skill, for searching [Bluesky](https://bsky.app) posts. It finds who shared an article, sweeps a site for links to it, and searches posts by words, author, hashtag or date. It was built for newsrooms tracking who picks up their stories, and it works for any Bluesky research.

> Not affiliated with or endorsed by Bluesky. The butterfly logo belongs to Bluesky PBC.

- **Three tools.** `bsky_article_posts` finds posts that link exact articles. `bsky_site_posts` sweeps a site for posts that link to it. `bsky_search_posts` searches posts by words, author, site, hashtag, mentions, language and dates.
- **Exact article matching.** It ignores `http` versus `https`, `www.`, tracking parameters and a trailing slash, and checks each post's link card and link text. Posts the search returns without a matching link are kept and flagged, not dropped.
- **Honest failures.** A failed search throws, and a bad address in a batch reports its own `error`. Nothing fails into an empty list. A partial result sets `moreResults`.
- **Read-only.** No account, no key, no writes. It calls only `api.bsky.app`.
- **One dependency.** TypeScript, with `typebox` for tool schemas.

## Install

```sh
openclaw plugins install @palewire/bluesky-search
```

The bundled skill, [skills/bluesky-search/SKILL.md](skills/bluesky-search/SKILL.md), appears once the plugin is enabled and tells an agent when to use each tool and how to read the results.

## Limits

- It finds posts that contain a link. A post that names a story with no link, or a screenshot, is not found.
- A site sweep finds only posts whose text has one of the query words. Pair it with article lookups for known stories.
- Counts are what search last indexed and run a little behind.
- `bsky_article_posts` matches the address you give. A mirror, archive copy or short link needs its own lookup.
- Bluesky's search is public and unofficial in places. Heavy or frequent use may be rate limited.

## Develop

```sh
npm ci --ignore-scripts
npm run check
```

Tests use fake network responses only. See [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md) and [RELEASING.md](RELEASING.md).

## License

MIT. See [LICENSE](LICENSE).
