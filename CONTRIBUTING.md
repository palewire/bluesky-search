# Contributing

Thanks for helping. Bug reports, ideas and pull requests are welcome.

## Set up

You need Node 24 and npm.

```sh
npm ci --ignore-scripts
npm run check
```

## Make a change

1. Branch from `main`.
2. Change `src/` and its tests. Tests use fake responses and never touch the
   network.
3. If you changed a tool's name or parameters, run `npm run plugin:build` and
   commit the regenerated `openclaw.plugin.json`.
4. Run `npm run check`.
5. Add a line under `Unreleased` in `CHANGELOG.md` for any change a user would
   notice.
6. Open a pull request and fill in the template.

## Ground rules

- The plugin stays read-only and keeps its dependencies minimal.
- A failed request is an error, never an empty result.
- Be kind. See the [code of conduct](CODE_OF_CONDUCT.md).
