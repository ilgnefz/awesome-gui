# Awesome Gui Frameworks

> Language: **English** · [简体中文](README.zh-CN.md)
>
> **Live site: <https://ilgnefz.github.io/awesome-gui-frameworks/>** — that is the site to browse and share; this repository is the data source behind it.

A GUI framework index grouped by programming language — native widgets, self-rendered engines, and WebView/hybrid — where every entry carries a one-line intro, a homepage, a repo, and a live star count.

## How to contribute

Everything on the site comes from JSON, so most PRs are pure data editing:

| Want to… | Touch |
| --- | --- |
| add or fix a framework | `data/languages/<lang>.json` + `data/i18n/*.json` |
| add a programming-language section | new `data/languages/<lang>.json` |
| add or adjust a tag | `data/tags.json` + `data/i18n/*.json` |
| add an icon | `assets/icons/` |
| improve a translation | `data/i18n/<locale>.json` |

A few rules apply to all of the above:

- **Structure and copy stay separate.** Links, tag ids, colors, and icons live in `data/languages/*.json`, `data/tags.json`, and `data/meta.json`; every human-readable string lives in `data/i18n/<locale>.json`. Copy inside a structure file, or a link inside a copy file, fails validation.
- **`data/frameworks.json` is generated.** Never edit it by hand — `scripts/build_data.py` regenerates it from the sources and sorts languages and frameworks alphabetically.
- **`id` values are permanent.** The copy files key off them, so never rename an existing one.
- **Names start with a capital letter.** `name` is a display string (`Gtkmm`, `Egui`, `Relm4`); brand spellings that already carry an uppercase letter near the front stay untouched (`wxWidgets`, `.NET MAUI`, `NW.js`).

### Use the local editor

One entry means four files (the source plus three copy files), so there is a small editor that writes them all:

```bash
python scripts/editor.py        # opens http://127.0.0.1:8765
```

On Windows use `py` or `python` instead of `python3` — the official installer ships `python.exe` only, so `python3` fails with "not recognized as an internal or external command".

Pick the languages (multi-select — the entry is written into every selected language file), fill in the form, tick tags, pick licenses (multi-select, saved as `A / B`), add an intro (optional), submit. It appends the entry to each `data/languages/<lang>.json`, adds `frameworks.<id>` to the three copy files, regenerates `data/frameworks.json`, and runs validation — **if validation fails, every changed file is rolled back**. An intro written in just one language is copied to the other two on save; if all three are empty the card simply shows no intro. While you type it also checks duplicates: `id`, `name`, and `repo` must be unique across the whole catalog (case and punctuation ignored), near-identical names and identical homepages are flagged. It only listens on `127.0.0.1`, so nothing is exposed to the network.

The editor UI itself is trilingual: switch between Simplified Chinese, Traditional Chinese, and English in the top-right corner (the choice is remembered). Tag and group labels, the preview, the check list, and the validation messages coming back from the server all follow that language.

The manual steps below are exactly what the editor does — useful when you need to edit several entries at once.

### Add a framework

**① Entry** — append to the `frameworks` array in `data/languages/<lang>.json`. Position doesn't matter; the build sorts it.

```json
{
  "id": "mygui",
  "name": "MyGUI",
  "homepage": "https://example.com/",
  "repo": "owner/repo",
  "tags": ["webview", "hybrid", "declarative", "windows", "macos", "linux"],
  "license": "MIT",
  "icon": ""
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `id` | ✓ | Globally unique, lowercase with hyphens, permanent |
| `name` | ✓ | Display name, never translated |
| `homepage` | | Must start with `http(s)://`; leave it empty when it points at the same page as the repo (the card already has a repo button) |
| `repo` | | GitHub `owner/name` (shows stars), or a full http(s) URL for other hosts such as GitLab / Gitee / Codeberg (links out, no stars); the button label and icon follow the host; empty hides the repo button |
| `tags` | ✓ | Ids from `tags.json`, including **at least one `render` tag** and the actual runtime platforms |
| `license` | | License ids as written upstream; multiple options joined with ` / ` (`MIT / Apache-2.0`, `GPL-3.0 / Commercial`) or written as an array `["MIT", "Apache-2.0"]`. Exceptions stay inline: `GPL-2.0 + Classpath Exception`. Empty shows "Unknown" |
| `status` | | Only `archived` or `beta`: shows a marker at the card's bottom-right with a small note under the description and can be filtered via the sidebar "Status" group; omit when normal |
| `icon` | | Local filename in `assets/icons/`, remote image URL, or empty |

**② Intro (optional)** — add one or two sentences under `frameworks` in the copy files (`data/i18n/zh-CN.json`, `zh-TW.json`, `en.json`):

```json
"mygui": "What it is, how it renders, and what it is good for."
```

Writing it in one language is enough: the editor copies it to the other two on save. All three may stay empty too — the card then just omits the intro. When editing JSON by hand, missing entries fall back to Simplified Chinese.

**③ Rebuild** — `python scripts/build_data.py && python scripts/validate_data.py`. The page reads only the generated file, so nothing changes until you rebuild.

A framework usable from several languages has one **real entry in each** corresponding `data/languages/<lang>.json` — there is no `languages` field and no build-generated mirror. Keep the copies in sync: validation rejects a duplicated `id` whose name, links, tags, license, icon, or status differ between files. The header "frameworks" total is de-duplicated by `id`.

### Add a language section

Create `data/languages/<id>.json` (`id` must equal the filename). Nothing goes into the copy files — a section shows only its name, no intro text.

```json
{
  "id": "zig",
  "name": "Zig",
  "color": "#f7a41d",
  "frameworks": [
    { "id": "mygui", "name": "MyGUI", "homepage": "https://example.com/",
      "repo": "owner/repo", "tags": ["native", "windows", "linux"], "license": "MIT", "icon": "" }
  ]
}
```

`color` is the nav dot (`#RRGGBB`); `id` is the section anchor and left-nav key. A section needs at least one framework, so only add a language you can fill in. Order comes from the build: alphabetical by `name`, with `#` sorted after `+`, so the C family reads C → C++ → C#.

### Add or adjust a tag

`data/tags.json` holds structure only, split into three groups:

```json
"webview": { "group": "render", "color": "#8b5cf6" }
```

- **`render`** — who actually draws the UI: `webview`, `native`, `self-rendered`, `browser`, `hybrid`. Every framework needs at least one.
- **`paradigm`** — how the UI is organized: `immediate-mode`, `retained-mode`, `declarative`.
- **`platform`** — the actual runtime targets, one tag each: `windows`, `macos`, `linux`, `ios`, `android`, `web`, `embedded`. There are deliberately no `desktop` / `mobile` / `cross-platform` tags: list the real targets and "cross-platform" becomes self-evident.

Add `label` and `description` under `tags` in all three copy files — the filter bar picks the tag up automatically. Every tag also carries its own `color`, used for the chip dot, border tint, and filter swatch; the seven platform tags each get a distinct hue so a card never shows a row of identical grey dots. Each platform tag also carries an `icon` (an inner SVG fragment such as `<path .../>`); cards show platforms **on their own row** as icon + name, and the sidebar chips get the icon too. The embedded platform uses a dedicated chip glyph. New platform tags may omit `icon` and fall back to text.

Status is not a tag: `status: archived` / `beta` shows a marker at the bottom-right of the card with a small note under the description, and the sidebar "Status" group filters them separately (AND combined with tag filters).

**License is not a tag.** On the card it sits directly under the name, in the same column beside the logo. Write the upstream license id in the framework's `license` field and the site classifies it: `GPL` / `LGPL` / `AGPL` / `MPL` / `EPL` / `CDDL` → Copyleft, `Commercial` / `Proprietary` → Commercial, anything else (MIT, Apache, BSD, ISC, PSF, Unlicense…) → Permissive, empty → Unknown. Separate multiple options with `/` (`MIT / Apache-2.0`); the whole string renders as one chip and is classified by the keywords inside it. Adding a new license therefore needs no data change at all.

### Add an icon

Drop the file into `assets/icons/` and set `"icon": "egui.svg"`, or point at a remote image such as `"icon": "https://cdn.simpleicons.org/electron"`. Missing or broken icons fall back to a gradient tile with the initial, so leaving `icon` empty is fine. Details in [`assets/icons/README.md`](assets/icons/README.md).

Rebuild afterwards (`python scripts/build_data.py`) — the page only reads `data/frameworks.json`, so editing the source alone leaves the icon invisible. The file name must match the one on disk exactly, case included; `Egui.SVG` against `egui.svg` fails validation (and would 404 on Linux).

A pure white or pure black grayscale logo needs only one file — no light/dark pair. `build_data.py` measures the icon's brightness into `iconTone`, and the page inverts it in whichever theme it would vanish in (light logos in the light theme, dark logos in the dark theme). Colored logos and logos with their own background (white mark on a black tile) are left alone; you can also force it with `"iconTone": "light" / "dark" / "none"` in the source file.

### Improve a translation

Edit `data/i18n/<locale>.json`. Never translate `name`, `id`, `repo`, `homepage`, tag ids, `color`, `icon`, or brand names (Rust, Go, C++…). The keys in `ui` must stay identical across locales; the star format `12k / 1.2m` is shared. The three language names in the top-right dropdown are hard-coded in `index.html` and always appear in their own language (简体中文 / 繁體中文 / English), so they are not part of the copy files. Traditional Chinese follows Taiwanese technical terminology (軟體、介面、控制項、宣告式、記憶體、快取), not a mechanical character conversion.

## Before you open the PR

```bash
python scripts/build_data.py      # merge sources into data/frameworks.json
python scripts/validate_data.py   # must exit 0 with no ✗ lines
python scripts/serve.py           # preview at http://127.0.0.1:8000, rebuilds on change
```

`serve.py` checks the sources (`data/languages/*.json`, `data/meta.json`, `assets/icons/`) on every page request and rebuilds when they are newer, so while previewing you can edit and just refresh. It also sends `no-store`, so you never see a stale copy. Plain `python -m http.server` does not do any of that — it only serves files, so after editing JSON or swapping an icon you must rebuild yourself or the page stays stale.

On Windows use `python` or `py`. For the preview you can also just double-click `serve.bat` in the repo root: it rebuilds first, then serves on 8000 and opens the browser. The very first run decodes every icon and takes a few seconds (later runs are cached by file fingerprint); the terminal prints `[build] 正在检查源文件并重建数据……` while it works, so that line means it is running, not hung.

Don't double-click `index.html` — under `file://` browsers block `fetch` of local JSON and the page shows a data-load error.

Checklist:

- [ ] `build_data.py` and `validate_data.py` both pass
- [ ] the regenerated `data/frameworks.json` is included in the diff
- [ ] tag / group copy exists in all three locales; the framework intro is written in at least one language, or intentionally empty
- [ ] new ids are unique, and no existing id was renamed
- [ ] multi-language frameworks have a matching real entry in every language file, with identical fields
- [ ] the PR covers one topic (one framework, one section, or one tag)

## CI and auto-merge

Every PR runs `.github/workflows/validate.yml` ("校验数据"): it rebuilds `data/frameworks.json`, runs `validate_data.py`, then checks that the generated file matches the sources — edit only the source files and forget the rebuild, and this step goes red. Errors show up as inline annotations on the PR's Files changed tab, with a summary in the job summary.

Once it passes, `.github/workflows/auto-merge.yml` takes over:

- PRs that only touch `data/**/*.json`, `assets/icons/`, or `README*.md` are approved by Actions and squash-merged automatically as soon as "校验数据" passes;
- PRs that touch `index.html`, `assets/js`, `assets/css`, or `.github/workflows` are only queued, and wait for a human approval;
- add the `no-automerge` label or convert the PR to a draft to skip both steps.

For an account's first PR to this repo, GitHub asks a maintainer to click "Approve and run workflows" before anything runs; from that account's second PR onward it is fully automatic.

There is also a daily `.github/workflows/stars.yml` ("更新 Star 快照"): every day at 02:17 UTC it runs `scripts/fetch_stars.py` with the built-in `GITHUB_TOKEN` and writes the star counts of all 125 GitHub repos into `data/stars.json`. It only commits when a number actually changed, so you won't get an empty commit every morning; the page renders those numbers on first paint instead of making every visitor hit GitHub's 60-requests-per-hour anonymous limit. Non-GitHub URLs (GitLab, Gitee, …) are skipped — there is no star count to fetch there.

Branch protection on `main` only blocks force pushes and deletions, not required status checks: a required check would reject this machine commit with `GH006` (a directly pushed commit carries no check status). Validation still gates merging — `auto-merge.yml` only queues a merge once "数据校验" succeeds.

## Live site

The site is served by GitHub Pages straight from `main`: **<https://ilgnefz.github.io/awesome-gui-frameworks/>**. There is no server-side build — the browser reads the JSON that `scripts/build_data.py` has generated, which is why every data PR must commit `data/frameworks.json` along with the source files. A merge to `main` goes live within a minute or so.

To preview locally, run `python scripts/serve.py` and open <http://127.0.0.1:8003/>; it rebuilds whenever a source file changes and sends `no-store`, so a refresh always shows the current data.

## License

Code, docs, and the catalog data (`data/**/*.json`) are [MIT](LICENSE) — reuse them freely, a link back is appreciated but not required. Entries are curated by hand and their homepages, repos, and project status can change upstream; names, trademarks, and icons belong to their respective owners.
