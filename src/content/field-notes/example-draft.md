---
title: "Example draft — this is what a field note looks like"
description: "A reference note so the collection isn't empty on first build. Won't render anywhere (draft: true). Replace with a real note, or delete, when the first live piece lands."
draft: true
tags: [example, scaffold]
---

This file exists so Astro's content loader has at least one `.md` file to look
at in `src/content/field-notes/`. It's marked `draft: true` in the
frontmatter, so it doesn't appear on `/field-notes/`, in the RSS feed, in
the agent-side index, or in the manifest's `published` list. It also won't
cross-post to Substack.

When the first real field note publishes, delete this file (or replace its
contents with the real note and flip `draft: false` + add a `published_at`
date). Either way it stops being a placeholder the moment there's a real
one.

## Frontmatter fields, for reference

- `title` — required
- `description` — one-liner used in the listing + `<meta description>` + OG tags
- `published_at` — when the note went live on coria.world (ISO date). Omit to keep as a draft; future-date to schedule.
- `draft` — belt-and-suspenders: `true` holds a note back even if `published_at` is set.
- `tags` — free-form list; humans don't see them, agents index them at `/for-agents/field-notes/tags/`.
- `substack_url` and `substack_cross_posted_at` — set automatically by the `substack-draft` Worker when it mirrors the note.
- `source_seed` — provenance back to `seedbed/<slug>.md` if Wed Creative Claude drafted the note.

## Body

Markdown. `*italics*`, `**bold**`, headings (`##`, `###`), lists, blockquotes,
`* * *` for section breaks. Same renderer that the scene reader uses, so
whatever reads well there reads well here.
