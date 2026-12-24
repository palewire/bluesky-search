# AGENTS.md

This repository is one OpenClaw plugin, `@palewire/bluesky-search`, with the
skill it bundles. Read this file before changing anything.

## Layout

- `src/bluesky-search-client.ts` holds the API logic: a `BlueskySearchClient`
  class. It takes an injectable `fetch`, so tests never touch the network.
- `src/index.ts` is wiring only: it declares the three tools and calls the client.
- `src/*.test.ts` are the tests (`vitest`).
- `skills/bluesky-search/SKILL.md` is the bundled skill. It is text only and is
  shown to an agent only when the plugin is enabled.
- `openclaw.plugin.json` is **generated** by `openclaw plugins build`. The fields
  `skills`, `categories`, `recommendedPrompts` and `toolMetadata` are kept by
  hand and survive a rebuild. Do not edit the rest. Run `npm run plugin:build`
  and commit the result.
- `assets/icon.png` is Bluesky's own butterfly, used unchanged. Do not redraw it.
- `scripts/pack-clawpack.sh` builds the archive that is published. Both CI and the
  release use it.

## Rules

- Everything is read-only: `GET` requests to the public search at `api.bsky.app`.
  The tools must never post, like, follow, log in or write files. There is no
  account and no key.
- A failed search must throw, and `bsky_article_posts` reports an `error` on the
  one address that failed. Nothing may fail into an empty list: "no posts" and
  "not checked" are different answers.
- The search finds nothing for an `http://` address, so every address is sent as
  `https://`. Article lookups keep and flag each post by whether its link card or
  link text equals the article, and never drop a post silently.
- Cursor paging is rejected for site searches, so they page back by moving
  `until`. The match-everything query `*` reads one page only. Keep both.
- Keep runtime dependencies to `typebox`. Adding one needs a reason.
- Keep this repository free of any employer or customer names. Use `example.org`
  in examples and tests.
- Write plain language in the skill and the docs. Add a doc comment to every
  exported function and say what it throws.
- Tests use fake responses only. No test may touch the network.

## Commands

- `npm ci --ignore-scripts` installs the locked tools.
- `npm run check` runs lint, format check, manifest validation, tests and the
  coverage floor. Run it before opening a pull request.
- `npm run format` formats the source.
- `npm run plugin:build` rebuilds the manifest after changing a tool.

## Workflows and releasing

- Pin every action to a commit, and pin ClawHub's reusable workflow to an exact
  commit. Review the diff before moving a pin.
- Publishing needs the `CLAWHUB_TOKEN` repository secret. Do not create, read,
  print or rotate it. A person does that. See `RELEASING.md`.
- `plugins build` never lowers the version floors. Set `openclaw.compat.pluginApi`,
  `openclaw.build.openclawVersion` and `install.minHostVersion` to the version you
  tested, and pin the `openclaw` dev dependency to it.
- Never push a version tag or publish without explicit human approval.
