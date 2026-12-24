# Releasing

The plugin, with its bundled skill, is published to [ClawHub](https://clawhub.ai)
by a GitHub Actions workflow when a version tag is pushed. Nobody publishes from
a laptop.

## How it works

1. Pushing a tag like `v0.1.0` starts `.github/workflows/release.yaml`.
2. The workflow runs every check, confirms the tag matches the `version` in
   `package.json`, and reads the matching `## [0.1.0]` section of
   `CHANGELOG.md`. A mismatch or a missing section fails the run.
3. It runs `scripts/pack-clawpack.sh`, which builds the plugin, packs it with
   `openclaw plugins pack` and adds the icon, README and license that command
   leaves out. The archive is uploaded as an artifact.
4. It calls ClawHub's reusable
   [`package-publish.yml`](https://github.com/openclaw/clawhub/blob/main/.github/workflows/package-publish.yml),
   pinned to an exact commit, to publish that exact artifact.
5. When ClawHub accepts the publish, it creates a GitHub release for the tag.
   The notes are the changelog entry and the ClawPack that was published is
   attached. A failed publish creates no GitHub release.

Every pull request and push to `main` runs the same build, pack and publish as a
**dry run**, which publishes nothing and needs no token.

## One-time setup (a person does this)

1. Create a ClawHub API token for the publishing account.
2. Add it as a repository secret named `CLAWHUB_TOKEN`.

ClawHub's docs describe keyless (OIDC) publishing for packages after a first
token-authenticated publish, but say tag-push publishes still need the token.
Move to keyless when that changes.

## Release checklist

- [ ] `npm run check` passes on `main`.
- [ ] Set `version` in `package.json` and run `npm run plugin:build`.
- [ ] Move the `Unreleased` entries in `CHANGELOG.md` under a new
      `## [x.y.z]` heading.
- [ ] Get explicit approval for the release.
- [ ] Merge, then tag the merge commit: `git tag vX.Y.Z && git push origin vX.Y.Z`.
- [ ] Watch the **Release to ClawHub** run finish, then check the package page
      on clawhub.ai and the new GitHub release. ClawHub scans each release, and it can sit as pending first.

## Moving the ClawHub pin

The workflow runs ClawHub's code with the token in scope, so the pin is a commit,
not a branch. To update it, read the diff of
`.github/workflows/package-publish.yml` between the old and new commit, then change
both `uses:` lines in `ci.yaml` and `release.yaml` together.

## Reusing this on another plugin

Copy `release.yaml` and the `pack` and `publish-dry-run` jobs from `ci.yaml`,
change the artifact file name, and add the `CLAWHUB_TOKEN` secret.
