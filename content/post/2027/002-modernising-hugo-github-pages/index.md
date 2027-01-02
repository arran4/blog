---
title: "Updating an Old Hugo Site: Locale, Layouts, and GitHub Pages Deployment"
date: 2027-01-02T16:51:00+11:00
draft: false
tags: ["hugo", "github-pages", "github-actions", "static-site", "migration", "ci-cd"]
categories: ["devops", "Web Development"]
---
<!-- cspell:words Ananke baseof baseURL Cheatsheets gohugoio minify Peaceiris relPermalink relURL subpaths taxonomies uglyURLs -->

A static site can be perfectly healthy in production and still fail to
build from its source. A small Hugo starter illustrates the difference:
the existing [GitHub Pages demo](https://arran4.github.io/githubpages/)
was serving output generated with Hugo 0.157.0, but its source did not
build with [Hugo 0.174.0](https://github.com/gohugoio/hugo/releases/tag/v0.174.0),
released on 31 December 2026.

The objective is not just to get a green workflow again. It is to
upgrade the templates, keep existing URLs working, verify the generated
site, and make the next deployment predictable. This article uses a
verified candidate from [the starter repository's upgrade PR](https://github.com/arran4/githubpages/pull/17)
as a concrete example. This is a migration guide for existing sites, not
content to copy into a new starter project. A new project can use the
starter's README and workflow directly. The upgrade PR is not merged or
deployed; the old published site and its rollback branch remain untouched.

For larger applications, integrate these changes with the existing
pipeline; see the [canonical CI/CD reference](https://arran4.github.io/blog/guidance/ci-cd/)
and the [developer information portal guide](https://arran4.github.io/blog/post/2026/058-hugo-book-github-pages-for-go-documentation/).
Do not replace application testing or release jobs with a static-site
workflow.

## 1. Start with a reproducible failure

Run the real generator against the checked-out source before editing
anything. Record the selected version, theme revision, build flags and
error, not just the fact that CI failed.

```sh
hugo version
hugo build --gc --minify --printPathWarnings
```

The checksum-verified 0.174.0 build of the old starter produced these
diagnostics (the relevant text is shown here):

```text
ERROR deprecated: project config key languageCode ...
Use locale instead.

ERROR deprecated: .Site.LanguageCode ...
Use .Site.Language.Locale instead.
```

These are not broken Markdown files, missing CSS or a GitHub runner
problem. They indicate an API change. The old names were deprecated in
Hugo 0.158.0; the tested 0.174.0 build rejects them. The
[language configuration documentation](https://gohugo.io/configuration/languages/)
and [site language API](https://gohugo.io/methods/site/language/) describe
the replacement.

### Configuration is not the same as template access

For a single-language project, the relevant change is:

```toml
# Before:
languageCode = "en-us"

# After (replace the old key, do not retain both):
locale = "en-US"
```

For multiple languages, migrate the corresponding entries within each
language's table. The language key and the locale need not be the same:
the key identifies the site's language configuration, while the locale
can identify a regional variant.

```toml
defaultContentLanguage = "en"

[languages.en]
  locale = "en-AU"
  label = "English"
  direction = "ltr"

[languages.ar]
  locale = "ar"
  label = "Arabic"
  direction = "rtl"
```

The corresponding template change in the starter is:

```go-html-template
<!-- Before -->
<html lang="{{ .Site.LanguageCode }}">

<!-- After -->
<html lang="{{ .Site.Language.Locale }}" dir="{{ .Site.Language.Direction }}">
```

Inspect every config file and copied theme override, not just the
top-level config. Look for the older language label and direction names
as well as the locale name. The RSS template, an alternate base layout,
or a language selector may contain a deprecated accessor that the home
page does not exercise.

```sh
git grep -nE 'language(Code|Name|Direction)|Language(Code|Name|Direction)' \
    -- '*.toml' '*.yaml' '*.yml' '*.json' '*.html' '*.xml'
```

Some matches will be in examples or historical notes. Read them in
context, rather than applying an indiscriminate text replacement.

For a site with an external theme, consider upgrading the theme
itself before editing copies of its internals. The
[Barcode Cheatsheets build failure](https://github.com/arran4/barcode-cheatsheets/actions/runs/53131058454/job/164527521352)
exposed the same class of problem. Its
[proposed fix](https://github.com/arran4/barcode-cheatsheets/pull/44)
updates to [Ananke v2.29.0](https://github.com/gohugo-ananke/ananke/releases/tag/v2.29.0),
uses the new locale/direction API, changes the old project configuration,
and updates the theme's repository reference. Its candidate was built
against Hugo 0.174.0. That is preferable to pinning an old Hugo merely to
keep obsolete theme code working.

An older known-good generator can be useful as a recovery measure. It
is not evidence that the source has been migrated.

## 2. Treat layout migration as a rendering change

Hugo introduced a new template system in 0.146.0. The current
[template type documentation](https://gohugo.io/templates/types/)
describes modern page layouts, base templates and partials. There are
legacy compatibility mechanisms, so an old directory may still work,
but the existence of an HTML file does not mean that the intended
template is selected.

For the small starter, these are the old and new layouts:

| Before | After |
|---|---|
| `layouts/_default/baseof.html` | `layouts/baseof.html` |
| `layouts/index.html` | `layouts/home.html` |
| Empty default list, separate `post/list.html` | `layouts/list.html` |
| Empty default single, separate `post/single.html` | `layouts/single.html` |
| `layouts/partials/` | `layouts/_partials/` |
| Standalone `layouts/404.html` | `layouts/404.html` using the shared base |

This is the mapping for this particular theme, not a prescription to
flatten every Hugo site. Retain specialised section, output format,
language and content-type templates where they are needed; check the
template selection rules before moving files.

The old starter repeated complete HTML documents for the home, post and
section pages. The migrated base has one shell shared by each page
layout. A small version of it is:

```go-html-template
<!DOCTYPE html>
<html lang="{{ .Site.Language.Locale }}" dir="{{ .Site.Language.Direction }}">
    {{ partial "head.html" . }}
    <body>
        {{ partial "header.html" . }}
        <main id="content">
            {{ block "main" . }}{{ end }}
        </main>
        {{ partial "footer.html" . }}
    </body>
</html>
```

Then a list layout declares the part it owns:

```go-html-template
{{ define "main" }}
<article>
    <h1>{{ .Title }}</h1>
    {{ .Content }}
</article>
<ul>
    {{ range .Pages }}
    <li><a href="{{ .RelPermalink }}">{{ .LinkTitle }}</a></li>
    {{ end }}
</ul>
{{ end }}
```

In the starter, the resulting list template is also used for taxonomies
and individual terms. It renders real lists instead of silently
falling back to the empty default. The shared head now includes the
existing viewport and metadata partial, and the shared shell is also
used for the 404 page.

### Preserve URLs, not old template filenames

A template directory is an implementation detail. URLs are an
interface, with readers, bookmarks and inbound links as consumers.
Changing from `_default` to current layout paths does not require
changing existing public paths.

The example keeps its existing `uglyURLs = true` setting. Its
`post/my-first-post.html`, for example, does not become
`post/my-first-post/` by accident.

Avoid links such as `href="/post/"`, which escape the repository
subpath on a project site. Use the actual page's relative permalink.
The starter's post page now links to its current section instead of
using a hard-coded parent path:

```go-html-template
<a href="{{ site.Home.RelPermalink }}">{{ site.Title }}</a>
{{ with .CurrentSection }}
  {{ if not .IsHome }}
    / <a href="{{ .RelPermalink }}">{{ .LinkTitle }}</a>
  {{ end }}
{{ end }}
```

For static assets such as a stylesheet, a path-aware helper such as
`relURL` serves the corresponding purpose. Keep custom-domain and
project-path behaviour in mind when adding navigation, resource URLs,
feeds or metadata.

## 3. Upgrade the publication boundary too

A Hugo build produces an ordinary static directory. Previously, the
small starter used the Peaceiris actions to build and commit that
directory into a `gh-pages` branch. GitHub then published the branch.

The [official Hugo GitHub Pages deployment guide](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)
now describes the direct artifact route. GitHub documents the same
approach in [using custom workflows with Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

There is a simpler boundary in this model:

1. Build the source into `public/` using the latest stable Hugo; log the resolved version.
2. Upload the generated directory as the Pages artifact.
3. Deploy that artifact, in a separate authorised job.

The build and deployment are separate operations even when they are in
one workflow. The build can safely run for a pull request, including a
fork or a repository that has not enabled Pages. The deploy job is
limited to the default branch, using the Pages environment and narrowly
scoped write permissions. No personal access token is needed simply to
publish the generated site.

### Use the actual deployment location

On a deployment-bound default-branch build, use the URL from
`actions/configure-pages`, rather than constructing a URL that assumes
every site lives at the repository name. Project sites, account sites
and custom domains differ.

A pull request does not need to invoke Pages configuration: it can
build against a representative project URL, or derive the expected URL
for the repository without write privileges. Keep the trailing slash
when overriding Hugo's base URL.

The key pieces of the starter's workflow are:

```yaml
permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pages: read
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
          submodules: recursive
      - uses: peaceiris/actions-hugo@v3
        with:
          hugo-version: 'latest'
      - run: hugo version
      # Build with --baseURL set to the configured or representative URL.
      # Configure Pages is conditional on a non-PR default-branch run.
      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v5
        with:
          path: ./public

  deploy:
    if: github.event_name != 'pull_request' && github.ref_name == github.event.repository.default_branch
    runs-on: ubuntu-latest
    needs: build
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v5
```

This is an excerpt, not a complete standalone workflow; the actual
[updated workflow](https://github.com/arran4/githubpages/blob/38d960d3e38c3ac04f81c23e23ac1bd229d17daf/.github/workflows/gh-pages.yml)
includes triggers, checkout, concurrency, latest Hugo installation, real URL
extraction and build validation. Its explicit action major references currently
resolve to the following releases:
[checkout 7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1),
[configure-pages 6.0.0](https://github.com/actions/configure-pages/releases/tag/v6.0.0),
[upload-pages-artifact 5.0.1](https://github.com/actions/upload-pages-artifact/releases/tag/v5.0.1),
[deploy-pages 5.0.1](https://github.com/actions/deploy-pages/releases/tag/v5.0.1),
and [actions-hugo 3.3.0](https://github.com/peaceiris/actions-hugo/releases/tag/v3.3.0).
The action major tags allow minor and patch updates; check and review changes
when adopting a new major.

A Pages artifact from a PR can be useful when a reviewer needs to
inspect real output. It must not deploy. For projects that need only a
build result, omit unnecessary artifact uploads; for human review, use
a deliberate short retention period and no private content in an
artifact intended for public publishing.

### Reproducibility and upgrade detection are different goals

The starter deliberately uses `hugo-version: 'latest'` and explicit
action major versions such as `actions/checkout@v7`. The build log records
the actual Hugo version, and strict checks expose new incompatibilities.
Dependabot can propose major action upgrades for review. There is no
pinned minor/patch number or separate Hugo checksum to maintain in every
new starter copy.

This is a compatibility-first template, not a release reproducibility
contract. A project that must rebuild an immutable historical release
can record and pin its verified toolchain and checksums separately.
The earlier migration investigation used the checksum-verified 0.174.0
binary to reproduce and compare the old site; that is useful evidence
of what was tested, not a reason to freeze the template's normal CI.
Barcode Cheatsheets also deliberately tests the newest Hugo. Do not hide
genuine errors by suppressing warnings or blindly lowering the version.

## 4. Verify the generated site, not only the exit code

A passing build can still omit a list, produce empty pages or send
navigation outside the expected site. For a template that may be copied
to different repositories, verify both root and subpath deployment.

```sh
hugo build --gc --minify --printPathWarnings --printUnusedTemplates \
    --panicOnWarning --baseURL https://example.invalid/ \
    --destination /tmp/hugo-root-preview

hugo build --gc --minify --printPathWarnings --printUnusedTemplates \
    --panicOnWarning --baseURL https://example.invalid/project/ \
    --destination /tmp/hugo-project-preview
```

Use disposable output directories. `--printUnusedTemplates` is a useful
diagnostic with comprehensive test content, not necessarily a permanent
strict gate for a site that intentionally includes optional templates.
`--panicOnWarning` makes a deprecation or path warning fail the build;
review and fix the cause.

For the starter's upgrade, the official Hugo 0.174.0 Linux binary was
downloaded and its archive matched the published checksum. Three
native builds were checked: the existing Pages URL, a synthetic root
URL, and a synthetic project subpath.

| Check | Result for each candidate build |
|---|---|
| HTML output | 14 pages |
| Internal links and asset paths | 60 checked, all resolved |
| Sitemap | 13 canonical URLs |
| XML feeds and sitemap | Parsed successfully |
| Expected content | Home, four posts reachable via section list, taxonomy content, 404, CSS |

The 13 canonical URLs in the candidate at the existing Pages base URL
were the same as those retrieved from the live 0.157.0 site's sitemap.
This is evidence of URL compatibility in the built candidate, not a
claim that it is already live.

The [initial hosted PR workflow run](https://github.com/arran4/githubpages/actions/runs/53240875359)
succeeded with the checksum-verified Hugo 0.174.0 installation, strict
build and Pages artifact upload. Configure Pages and deployment were
explicitly skipped. The [revised hosted PR run](https://github.com/arran4/githubpages/actions/runs/53256538845)
resolved `latest` to Hugo 0.174.0, passed the strict build and uploaded
its artifact. Configuration and deployment were again skipped for the PR.
The three native builds also passed. A green PR must never be interpreted
as proof of production deployment.

## 5. Cut over an existing branch-published site carefully

For a new repository, select **GitHub Actions** as the publishing source
in Settings → Pages and enable the reviewed workflow.

An existing branch-published site needs a deliberate transition. See
the [GitHub publishing source documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

1. Preserve the current publishing source, generated branch and any
   custom-domain configuration. Establish the baseline public URL,
   sitemap and a few representative pages.
2. Review and verify the replacement workflow on a PR. Confirm the
   deploy job cannot run on a PR.
3. Merge only after review. When ready to publish, explicitly switch the
   source to **GitHub Actions** in Settings → Pages. If the first main
   workflow starts before switching, rerun it afterward.
4. Run the default-branch workflow and check its environment URL. Verify
   the live homepage, existing post URLs, CSS, feeds, taxonomy pages and
   404 behaviour. Test the configured custom domain, if present.
5. Keep the old generated branch until the new site is verified. If a
   deployment fails, restore the previous publishing source and verify
   that the old site is serving again. Do not assume that changing the
   settings is itself confirmation that recovery succeeded.

The example's settings have not been changed yet. The cutover and
post-deployment checks are deliberately separate from verification on
the upgrade PR. A maintenance release or tag may be useful as a
reference for people who have copied the starter, but deploying a
website and releasing software are different lifecycle events.

## Checklist for the next Hugo upgrade

- Read the actual errors and check the official release and API
  documentation.
- Upgrade a maintained external theme where possible. Audit local
  template overrides after that upgrade.
- Preserve URL and content contracts across theme/layout changes.
- Build and inspect both root and subpath configurations; verify
  representative content, local links, assets, feeds and the sitemap.
- Use official Pages artifact publishing, with strictly separate build
  and deployment permissions.
- Verify the live site after an explicit cutover, and retain rollback
  until that verification succeeds.

This is useful for any copied Hugo theme, not just the starter. The
migration is finished when the source builds on a supported generator,
the rendered artifact is correct, and the published site is verified,
not merely when an old version can be persuaded to build it again.
