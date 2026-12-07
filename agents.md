# Agent Instructions

## Content Conventions

All markdown posts must have a valid hugo front matter header containing at least:
- title
- date
- draft
- tags
- categories

### Guidance Taxonomy

The `guidance` taxonomy is reserved for articles that are CURRENTLY RECOMMENDED guidance for a named concept (e.g., `ci-cd`, `go-testing`). It differs from `tags` (which describe what an article is about) and `categories` (broad organization).

- A guidance term may contain one article or a complementary set of current articles.
- Do not interpret the "newest article" as automatically authoritative.
- **Supersession Rule:** When a future article supersedes an existing current article, the relevant `guidance` term should be removed from the superseded article and added to the replacement in the same change.
- Older/superseded articles remain available through normal tags/categories and direct links; they simply cease to be members of the current guidance set.
- Do not repurpose the existing `series` mechanism for this.

You should check that all files have valid front matter headers. For example, using a simple grep command:
```bash
find content/post -name "*.md" -not -name "_index.md" -print0 | while IFS= read -r -d '' file; do
  if ! head -n 1 "$file" | grep -q "^---$"; then
    echo "Error: $file is missing a front matter header."
    # do not exit 1 directly inside while loop as it fails the bash environment
  fi
done
```

## Post Discussions

Each published post should have a direct discussion URL in its YAML front matter,
in a field named discussion. The single-page footer renders it when available.
Do not use Giscus or GitHub search links in place of this URL.

The Sync blog post discussions workflow runs on changes to published posts and
on manual dispatch. It matches legacy discussions by post path or an unambiguous
title, creates genuinely missing discussions in Announcements, and opens a draft
PR recording the real URLs. Review and merge this generated PR. Do not invent
discussion IDs in new posts. Preserve the original published post dates.

The repository's Actions settings must allow workflows to create pull requests.

## Nested Directories

Hugo requires `_index.md` files in nested content directories (like `content/post/<year>/`) to render category listing pages correctly. If you create a new year directory or any nested directory, you must also create an `_index.md` file within it containing basic front matter (e.g., `title: <Year> Posts`). You can easily create this using a one-liner like:

```bash
echo -e "---\ntitle: 2027 Posts\n---" > content/post/2027/_index.md
```

You should verify this by running:
```bash
find content/post -mindepth 1 -maxdepth 1 -type d -print0 | while IFS= read -r -d '' dir; do
  if [ ! -f "$dir/_index.md" ]; then
    echo "Error: Missing _index.md in $dir"
  fi
done
```

## Submitting changes

Maintain **one open human-review pull request per blog article** (including its page bundle, diagram sources and generated assets). Before opening a new PR, check for an existing open PR for that article; add subsequent requested changes to its branch until the user merges it. After merge, start a fresh PR from the default branch for later changes. Do not open parallel or stacked article-edit PRs merely to separate successive feedback. If an existing PR is not based on the current default branch, reconcile it without losing its changes. This does not replace the separate discussion synchronization workflow described above.

For diagram articles, render every standalone D2 entry point to its PNG and SVG, and commit both alongside the source before handing the PR over for review. Shared imported definitions are not standalone images and must not be published as diagrams. Verify all referenced assets exist on the latest PR head and match the source/imports (use a render checksum manifest where available). CI rendering must commit only to the existing PR branch, not create branches or pull requests. A running workflow does not determine draft status. Stale or missing images prevent a completed visual-review handover, even when the PR is marked Ready for review.

All changes to this repository must be made on a non-default branch and submitted through a pull request. Do not commit changes directly to `main` or another default branch.

Unless the user explicitly requests otherwise, **create each pull request as a draft and keep it in draft until it is ready for human review**. Draft means implementation, documentation, manual testing, conflict resolution, or corrective work is still required. It is not a marker that no human has reviewed the PR yet. **CI status and draft status are independent:** queued, pending, or running checks must not keep an otherwise complete PR in draft. A known CI failure requiring correction is grounds to return it to draft.

Before marking a pull request **Ready for review**:

- Confirm the intended scope is implemented and inspect the complete diff for accidental or unrelated changes.
- Run the repository's required local checks where available. Report applicable GitHub Actions checks separately; do not require queued or running checks to finish before marking an otherwise complete PR ready. Investigate and correct known failures.
- Confirm the branch is mergeable without unresolved conflicts and there are no known blocking defects, incomplete tasks, or unaddressed review comments.
- Update the PR description with what was tested, the results and any relevant limitations. Document unavailable or incomplete verification. Keep the PR in draft if corrective work or required manual verification remains outstanding; do not keep it in draft merely because CI has not finished.

When implementation is complete and no known failures or other corrective work remain, mark the PR **Ready for review** so a human can assess and decide whether to merge it. Human review and approval occur **after** this transition; do not keep a fully verified PR in draft simply because no human has approved it yet. **Ready for review is not permission to merge.** Do not merge automatically without a separate instruction.

Before submitting any changes, you must run the spell checker to ensure there are no spelling errors in the documentation and content files.

Run the following command:
```bash
npx cspell --config .cspell.json "README.md" "content/**/*.md"
```

### cspell vocabulary scope

Treat spelling exceptions as narrowly scoped as practical. Do not add a word to a cspell allow-list until you have first checked that it is intentional rather than a typo.

Prefer an article-local cspell directive when a word is specific to one article or only appears in one or two articles. Put the directive immediately after the article front matter, for example:

```html
<!-- cspell:words joobq oobjq -->
```

If the same uncommon word is needed in two articles, it is normally better to add the local directive to both articles than to make the word global.

Add a word to the `words` array in `.cspell.json` when it is genuinely repository-wide vocabulary: for example, a project name, product name, technical term, command, identifier family, or other spelling that is expected to recur across at least three articles or is clearly part of the blog's general vocabulary. The three-article threshold is a default rule; a word that is obviously repository-wide may be global earlier, while a narrowly related term should remain local even if repeated in a small article series.

When editing spelling exceptions:
- keep both local `cspell:words` lists and the global `.cspell.json` `words` array alphabetically sorted, case-insensitively;
- do not keep the same exception both locally and globally unless there is a specific reason;
- remove obsolete exceptions when the underlying text is removed or corrected;
- when you encounter an existing global exception that is only used by one or two articles, move it to those articles if doing so is part of the current change and does not create unrelated churn;
- run the full repository spell-check command after changing either local or global spelling exceptions.

## Post Dates

When creating or modifying new articles (posts) in the blog, ensure that the `date` field in the front matter is updated to the current date/time on every commit. Continue to update this date on each commit until the article is first merged into the blog repository (i.e. to keep the published date matching the merge date). Once an article has been merged, its `date` should not be updated further.