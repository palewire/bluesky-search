# example-plugin

A template for an [OpenClaw](https://openclaw.ai) plugin that bundles a skill, published to [ClawHub](https://clawhub.ai) from GitHub Actions. It is a TypeScript counterpart to [python-open-source-template](https://github.com/palewire/python-open-source-template), and follows the layout of OpenClaw's own packaged plugins.

Click **Use this template**, then follow [TEMPLATE_SETUP.md](TEMPLATE_SETUP.md). Delete this paragraph and write your own README when you are done.

## What you get

- **A tool plugin.** One read-only example tool, `example_lookup`, built the way core plugins are: a client class with an injectable `fetch`, and thin wiring in `src/index.ts`.
- **A bundled skill.** Text only, shown to an agent only when the plugin is enabled.
- **A generated manifest.** `openclaw plugins build` writes `openclaw.plugin.json`, and CI fails if it drifts.
- **Checks.** `oxlint`, `oxfmt`, `tsc`, `vitest` with a coverage floor, pre-commit, Zizmor, CodeQL, Scorecard and Dependabot.
- **Releases.** Push a `v*` tag. CI runs every check, packs the archive, publishes to ClawHub with a pinned reusable workflow, and creates a matching GitHub release. Every pull request runs the same publish as a dry run.
- **Docs for people and agents.** `AGENTS.md`, `CONTRIBUTING.md`, `RELEASING.md`, `SECURITY.md`, issue and pull request templates.

## Install (once you have renamed it)

```sh
openclaw plugins install @OWNER/example-plugin
```

## Develop

```sh
npm ci --ignore-scripts
npm run check
```

## License

MIT. See [LICENSE](LICENSE).
