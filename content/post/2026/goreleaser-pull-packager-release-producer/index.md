---
title: "Canonical GoReleaser and Pull Packager release configuration"
date: 2026-12-25T21:32:00+11:00
draft: false
guidance: ["ci-cd"]
tags: ["goreleaser", "pull-packager", "github-actions", "release", "packaging"]
categories: ["devops", "reference"]
discussion: "https://github.com/arran4/blog/discussions/344"
---

<!-- cspell:words dodoc -->

Use one release pipeline, not one publisher per package manager. GoReleaser builds and uploads the application assets; Pull Packager derives package definitions from those actual assets; the publisher then makes the complete release visible. Independent receivers install, verify and distribute the packages.

This is the producer module for the [canonical GitHub Actions CI/CD reference](https://arran4.github.io/blog/post/2026/043-canonical-github-actions-ci-cd-super-reference/#277-goreleaser-publisher). Keep the routing, tests, version selection and release-ready gates there. The [package distribution models](https://arran4.github.io/blog/post/2026/package-distribution-models/) explain why this separates delivery from distribution.

## Release lifecycle

1. Select the version and pass the release validation gate. Establish the actual immutable remote Git tag at the validated commit. For a manual patch/minor/major release, dispatch the existing tag publisher after establishing that tag; a tag created using the workflow token does not automatically start another tag workflow. Do not use a branch name, moving `latest` tag, or local-only tag as the application release identity.
2. Run GoReleaser against that tag. It owns the GitHub Release, including its changelog, binaries, checksums and any native packages it deliberately retains. Create the release as a draft.
3. Generate package definitions from the same draft assets and the checked-out tagged configuration. Upload them and the completion index using Pull Packager.
4. Publish that same draft only after successful package generation/upload and verification of its index. A failed step leaves the draft unpublished; publishing is not an unconditional cleanup step.
5. Receivers discover the published indexed release on their own schedules or explicit dispatches. Native installation, distribution-repository verification, ownership and publication remain receiver responsibilities.

DRAFT is a staging state of the release, not a version suffix or a pull-request status. There is one release and one transition to published. Do not combine this with a second generic GitHub Release publisher.

## `.goreleaser.yaml`

Keep the actual project's builds, archive selection and native output configuration. A typical v2 producer can use GoReleaser's conventional names and archive formats:

```yaml
version: 2
archives:
  - formats: [tar.gz]
    format_overrides:
      - goos: windows
        formats: [zip]
release:
  draft: true
  prerelease: auto
```

`draft: true` belongs here because GoReleaser is the release creator. Do not create and republish additional empty drafts in CI merely to attach package definitions. `prerelease: auto` preserves the distinction between real prerelease tags and stable tags. Snapshot builds are different: run without publication.

Remove migrated cross-repository publishers (for example, direct Homebrew cask publication) and their write credentials. A project may retain its nFPM packages or container image builds if those are real release products; do not generate the same distribution twice.

## `.pull-packaging.txtar`

Keep ecosystem-specific declarations with the application source. Defaults resolve conventional binary names and archives; explicit selections are needed where the platform or archive family is ambiguous. Start with the targets the project actually supports, for example:

```text
-- config.json --
{
  "license": "MIT",
  "targets": {
    "cask-binary": {},
    "arch-binary": {},
    "scoop-binary": {},
    "ebuild-binary": {
      "category": "app-misc",
      "dodoc": ["README.md", "LICENSE"]
    }
  }
}
```

The licence, category and installed documentation above are examples, not policy for every application. These files must actually exist in the selected archive. Preserve package identity, runtime dependencies and install layout during migration rather than copying old recipes blindly. See the [producer guide](https://arran4.github.io/pull-packager/docs/producer/) and [configuration reference](https://arran4.github.io/pull-packager/docs/reference/) for supported targets and overrides.

## `.github/workflows/ci.yml` (the publisher module)

Use this only on the canonical tag publisher route after release validation. An earlier branch dispatch prepares the tag; an actual tag-ref run publishes it. The following is a job fragment, not a second complete workflow:

```yaml
  publisher:
    needs: [route, release-ready]
    if: ${{ needs.route.outputs.publisher == 'true' && needs.release-ready.result == 'success' && startsWith(github.ref, 'refs/tags/') }}
    runs-on: ubuntu-latest
    concurrency:
      group: ${{ github.workflow }}-publish-${{ github.ref }}
      cancel-in-progress: false
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: actions/setup-go@v7
        with:
          go-version: stable
      - uses: goreleaser/goreleaser-action@v7
        with:
          distribution: goreleaser
          version: latest
          args: release --clean
        env:
          GITHUB_TOKEN: ${{ github.token }}
      - name: Attach package definitions
        uses: arran4/pull-packager@latest
        with:
          mode: release
          tag: ${{ github.ref_name }}
          upload: 'true'
      - name: Publish verified draft
        env:
          GH_TOKEN: ${{ github.token }}
          TAG: ${{ github.ref_name }}
        run: |
          set -euo pipefail
          test -s candidate/pull-packager-index.json
          gh release edit "$TAG" --draft=false
```

The route must exclude snapshot/test-only tags from this real publisher. Retain a GoReleaser major-version compatibility constraint if the project's configuration requires it; do not hardcode an old Pull Packager executable version or an application release tag. The standard rolling Action reference selects the appropriate released executable by default. Set `packages: write` only when publishing containers or other GitHub Packages. The producer's repository token suffices for its own release; do not add a personal access token for a receiver repository.

Pull Packager's release mode does not publish the draft. `upload: 'true'` is explicit; the default is read-only. `candidate` is the default output directory and must be new. The release mode checks selected archive members and records generated package files and SHA-256 hashes; it uploads the index last. The minimal final gate shown above relies on the preceding successful upload action, not just the presence of a local file. Keep additional application-specific release checks before that final transition when needed, especially where several producer invocations contribute to one draft.

## Checks, snapshots and recovery

- Normal pull requests run GoReleaser configuration checks and `release --snapshot --clean` where the project's release build is relevant. They do not attach files to a live release or publish one. Read-only package generation against a suitable existing non-indexed release can test compatibility, but is not proof that a newly built snapshot's assets are valid; never pin a historical release forever just to keep this test working.
- Keep actual tag-asset validation in the release pipeline. The receiver's generic native verification should test the generated candidate, including real package identity and installation; avoid copying a recipe verifier into every application's YAML.
- On a retry, inspect the remote tag, draft state and asset inventory first. If no release exists, the ordinary publisher can run. An incomplete draft is not permission to move the tag or overwrite assets. Resume only from a verified immutable tag with complete producer artifacts; the current uploader does not silently replace conflicting assets. Investigate and repair incomplete drafts explicitly.
- If a complete index already exists, do not re-run the initial uploader: it refuses that state. Verify the existing draft's tag, expected assets, index identity and indexed bytes before publishing it without rebuilding. If the release is already published, verify the outcome and stop; do not reopen or overwrite it automatically.
- If any receiver fails after a successful release, replay or fix the receiver using the existing indexed release. Do not create another application version merely to retry delivery.

The ordinary one-configuration example is deliberately short. Multi-configuration/multi-runner release aggregation and reusable completion verification are tracked in [Pull Packager #257](https://github.com/arran4/pull-packager/issues/257); do not assume that gate is implemented in the released Action or duplicate it into every producer.

## Working example

The [Go Subcommand migration](https://github.com/arran4/go-subcommand/pull/587) removes its legacy Homebrew write path, uses a GoReleaser-owned draft, attaches Pull Packager recipes and then publishes. The [Pull Packager release Action inputs](https://arran4.github.io/pull-packager/docs/reference/#producer-action-release) are authoritative for the current interface. For GoReleaser-specific configuration, see [Assembling a `.goreleaser.yaml` file](https://arran4.github.io/blog/post/2026/023-assembling-goreleaser-yaml/).
