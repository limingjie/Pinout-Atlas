# Contributing Pinouts

Use **Share → Prepare Library Submission** in the editor, then open a
GitHub pull request adding one file:

`library/<category>/<family>/<PART>--<PKG>.json` (category: one of
`mcu` / `logic` / `analog` / `board` — see `library/README.md`)

Layers: **Examples** (curated, EXAMPLE first) · **Verified** (maintainer
checked pin 1 / power / ground against the datasheet) · **Community**
(PR + CI validation + human review). Your share links/drafts are never
published. Library data is CC0-1.0; code is MIT. Add the datasheet URL
to `meta.source`. CI validates JSON, pin counts and rendering; merge is
moderation, takedown is delete + rebuild.
