# Agent instructions

## Posts and guidance

Every post requires valid Hugo YAML front matter with title, date, draft, tags and categories. Nested content directories, including year directories, need an `_index.md` with basic front matter. Update a new article's date on each commit until first merge; never change its original publication date afterward.

The `guidance` taxonomy marks CURRENTLY RECOMMENDED articles for a concept, possibly a complementary set. Tags describe subjects; categories organize broadly. Newest is not automatically authoritative. When replacing current guidance, remove the relevant guidance term from the superseded article and add it to the replacement in the same change. Older articles remain available; do not repurpose series.

Published posts link their actual direct discussion URL in the `discussion` front matter, not Giscus or search links. The discussion synchronization workflow matches legacy discussions by path or unambiguous title, creates genuinely missing discussions in Announcements, and opens a draft PR recording real URLs; review that PR. Never invent discussion IDs. Actions must be permitted to open pull requests.

## Article changes and review

Follow [PR forests](https://arran4.github.io/blog/post/2026/061-pr-forests-and-merge-order/) for general dependency and review guidance. Use non-default branches and do not merge without separate authorization. Maintain one open human-review PR per article and its bundle/assets; incorporate subsequent feedback in that branch until merged. Reconcile outdated branch bases without losing changes. The separate discussion workflow is exempt.

Draft means implementation or corrective/manual verification work remains, not an awaiting human review or CI result. Default to draft during development; mark otherwise complete, inspected and mergeable work ready even with CI pending. Report applicable checks and limitations; known failures requiring correction belong in draft.

Render each standalone D2 diagram entry point to both PNG and SVG alongside source; shared imports are not standalone diagrams. Verify the latest branch's images are present and match source/imports, using render checksums where available. CI must render into the existing PR branch, not create follow-up branches or PRs. Missing/stale images prevent visual review handover.

## Spelling

Before submitting run:

```sh
npx cspell --config .cspell.json "README.md" "content/**/*.md"
```

Correct typos before adding exceptions. Use article-local directives immediately after front matter (`<!-- cspell:words ... -->`) for intentional vocabulary specific to one or two articles. Use `.cspell.json` words for repository-wide vocabulary, typically three or more articles; narrow series-specific exceptions may remain local. Keep lists alphabetically sorted case-insensitively, avoid duplicates, remove obsolete words, and move unnecessarily global words to local directives when within scope. Run the full checker after changing exceptions.
