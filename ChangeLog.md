# Changelog

## v1.0.3

CI action up to date

- CI action bumped: codeql-action v4.39.7 (01/01/2027)

## v1.0.2

License headers, shorter comments and dependencies up to date

- Development dependencies: security advisories fixed within their ranges (30/12/2026)
- License header on every source file (30/12/2026)
- Comments: shortened, one line each, in English (30/12/2026)
- Dependencies: patched versions forced on those `npm audit` reported (30/12/2026)

## v1.0.1

CI no longer failing on an outage of Codacy

- CI: upload of the coverage to Codacy no longer blocking (26/12/2026)

## v1.0.0

Notifications of the c975L mobile apps

- `news`: what a site publishes found by the phone itself about once a day and told in one notification, off until the user turns it on, nothing sent about the phone (25/12/2026)
- `news-switch`: switch asking the user, leading to the phone's settings once they refused for good, in the words and colours of the app (25/12/2026)
- `push`: notifications sent by the site, token of the phone handed once allowed, handed again when it changes and taken back (25/12/2026)
- `permission` and `watch`: question of the phone with Android's channel, taps handed to the app (25/12/2026)
- `testing`: stubs of the notifications and of the tasks run by the phone, for `node --test` (25/12/2026)
- Skill for the coding agents of the apps, shipped in the package and checked by a test (25/12/2026)
