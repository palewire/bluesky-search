# Setting up a new plugin from this template

Delete this file when you are done.

## 1. Create the repository

Click **Use this template** on GitHub, or run:

```sh
gh repo create OWNER/my-plugin --template palewire/openclaw-plugin-template --public --clone
```

## 2. Rename the placeholders

```sh
scripts/rename.sh my-plugin "My Plugin" MYPLUGIN OWNER
npm install
npm run plugin:build
npm run check
```

This replaces `example-plugin`, `example_lookup`, `EXAMPLE_API_KEY` and the class names, and renames the files. Then delete `scripts/rename.sh`. Also set the copyright holder in `LICENSE`, the author in `package.json`, and the names in `.github/CODEOWNERS`.

## 3. Write the plugin

- Put every HTTP call in the client class in `src/<slug>-client.ts`. Keep `src/index.ts` as wiring.
- Write the tests with fake responses only. Never touch the network or a real key.
- Rewrite `skills/<slug>/SKILL.md`. Keep it about judgment, not plumbing.
- If the plugin needs no key, delete `src/credentials.ts`, its test and the `apiKey` config and `uiHints`.
- After changing a tool, run `npm run plugin:build` and commit the manifest.

## 4. Set the listing

- **Icon.** Replace `assets/icon.png` with a square PNG, 512×512 recommended, that still reads at 16 px. Use a mark you have the right to use. It is picked up with no manifest field.
- **Category.** Set `categories` in `openclaw.plugin.json` to the best fit. New publishes accept `research` and `data-analytics`; check ClawHub for the current list.
- **Prompts.** Write three `recommendedPrompts`, each under 128 characters.
- **Tool metadata.** Keep `replaySafe: true` on read-only tools.
- **Description.** Write one plain sentence in `package.json`, with no "OpenClaw plugin:" prefix. ClawHub reads it from there, and it updates only when you publish a new version.

## 5. Check the version floor

`openclaw plugins build` never lowers `openclaw.compat.pluginApi`, `openclaw.build.openclawVersion` or `install.minHostVersion`, and a `latest` dev dependency can raise them past the version you actually run. Pin the dev dependency to a version you tested, and set all three floors to it. If they are too high, your plugin will refuse to install on older hosts.

## 6. Publish

1. Create a ClawHub token and add it as the `CLAWHUB_TOKEN` repository secret. A person does this, never an agent.
2. Open a pull request. The dry-run publish must pass.
3. Merge. Set the version in `package.json` and a matching `## [x.y.z]` section in `CHANGELOG.md`.
4. Push a tag that matches: `git tag vx.y.z && git push origin vx.y.z`.
5. Watch the release run. ClawHub scans the package, so it can take several minutes to go public.
6. Test an install from ClawHub on a clean OpenClaw before you tell anyone.

## 7. Repository settings

Squash merges only, delete branches on merge, wiki and projects off, Dependabot security updates and secret scanning on, and Actions tokens read-only. Add topics `openclaw`, `openclaw-plugin` and `openclaw-skill`.

## Lessons built into this template

- `openclaw plugins pack` leaves out the icon, README and license, so `scripts/pack-clawpack.sh` adds them.
- ClawHub's reusable workflow needs `actions: read` in the calling job, or GitHub refuses to start the run.
- The release job does not cache dependencies, so a poisoned cache cannot reach a published archive.
- Skills cannot publish keylessly yet, so a token is needed. Check whether that has changed.
- The plugin API is experimental. Check OpenClaw's release notes when you bump the floor.
