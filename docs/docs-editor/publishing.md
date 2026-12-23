---
sidebar_position: 2
---

# Publishing content

Content on an ARR site is written outside the CMS and **synced** in —
every synced page arrives as a **draft**. Nothing goes live without a
human confirming it.

## The lifecycle

```text
content written in the content repository
→ synced to the site as a draft
→ reviewed by an editor
→ published (one page at a time)
```

## What this means for you

- A page you have not yet published is invisible to visitors — only
  logged-in editors can see drafts.
- Publishing is always **per page**: you confirm exactly the document in
  front of you, never a batch.
- If synced content was edited manually in the admin, the next sync
  overwrites those edits — the content repository is the source of truth.

## Media

Media has no draft state: an image file is live the moment it is synced.
What **is** versioned is the *reference* — the image markup lives in the
page, so a draft page can point at a new image and the combination is
visible in the release preview before anything goes live.

This only works with **versioned media filenames**. If you replace the
binary behind an existing filename, the new file is live immediately on
every page that references it — published pages included, with no preview
step. Always add changed images under a new filename
(`hero-v2.png`, not `hero.png`) and reference the new name in the draft;
publishing the page then switches the reference atomically.
