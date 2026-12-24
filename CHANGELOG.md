# Changelog

All notable changes are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1]

### Fixed

- A search that stopped at the post limit partway down a short page said `moreResults` was false. It now says true whenever posts were left unread.

## [0.1.0]

First release.

### Added

- `bsky_article_posts`: finds Bluesky posts that link to exact articles, ignoring
  `http` versus `https`, `www.`, tracking parameters and a trailing slash, and
  flags any post with no matching link.
- `bsky_search_posts`: searches posts by words, author, site, hashtag, mentions,
  language and dates, newest first or best match.
- `bsky_site_posts`: sweeps a site for posts that link to it and match query words
  since a date.
- A bundled skill that explains which tool to use and how to read the results.
