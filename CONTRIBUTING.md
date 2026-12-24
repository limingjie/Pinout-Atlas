# Contributing Pinouts

Follow the [Library Submission guide](docs/library-submission.md)
(Share → **Library Submission** in the editor links to it), then open
a GitHub pull request adding one file:

`library/<category>/<family>/<PART>--<PKG>.json` (category: one of
`mcu` / `logic` / `analog` / `board` — see `library/README.md`)

Layers: **Verified** (maintainer checked pin 1 / power / ground
against the datasheet) · **Community** (PR + CI validation + human
review). Your share links/drafts are never
published. Library data is CC0-1.0; code is MIT. Add the datasheet URL
to `meta.source`. CI validates JSON, pin counts and rendering; merge is
moderation, takedown is delete + rebuild.
