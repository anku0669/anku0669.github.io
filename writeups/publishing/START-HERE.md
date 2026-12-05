# FIELDNOTES / Writeup publishing package

Prepared for `anku0669/anku0669.github.io`.

## Publish the archive (no terminal needed)

1. Extract this ZIP. In `upload/`, there are **13 JSON files**: `catalog.json` and 12 subject packs.
2. Review the prepared public edition, including the publication rights of imported material. The original Markdown archive was not changed. Recognizable credential and challenge-flag patterns were screened; this is not a comprehensive secret audit.
3. Open https://github.com/anku0669/anku0669.github.io/upload/main/writeups/data in your signed-in browser. Drag all 13 JSON files from `upload/` into the upload area. Do not upload the whole ZIP or the parent folder.
4. Commit to `main`. Visit https://github.com/anku0669/anku0669.github.io/actions to verify the Pages deployment, then visit https://anku0669.github.io/writeups/.

You may also preview the data privately at the live Fieldnotes installation screen by selecting the 13 JSON files; this does not publish them.

## Publish from a Mac terminal (optional)

Open Terminal in this extracted folder. Git must already be authenticated (for example, through GitHub CLI or SSH). No tokens are collected by the publisher.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 publish.py --install
```

Type `PUBLISH` when the script asks. It pushes only generated JSON data files; it refuses to overwrite an existing catalogue on initial install. For SSH authentication, append `--repo git@github.com:anku0669/anku0669.github.io.git`.

## Add new writeups anytime

**One command** after initial setup (the latest catalogue is cloned from GitHub, so earlier articles are retained):

```sh
python3 publish.py --add ~/Desktop/new-writeup.md
```

You can pass multiple Markdown files, a directory, or a ZIP. Use a stable, unique source filename for each article; reusing a filename updates the corresponding existing article. Review generated output before publication.

If you prefer to use the browser, keep your current 13 JSON files in `upload/`, then run `python3 build_library.py --merge ~/Desktop/new-writeup.md`. Upload the updated files as above. Ensure the local archive is the latest version, or use the publisher to merge against GitHub's current data.

## What was prepared

- 492 Markdown entries, including an archive README/index, organized into 12 subject areas.
- 489 full-text public-edition entries, 3 reference-only entries (an identified external copy and two current Advent of Cyber 2026 solutions). The importer preserves available source dates and explicit author credits; it does not invent ownership or publication dates.
- 1,543 pattern-based redactions, including recognizable cloud keys and challenge flags. Review remaining content for secrets, third-party rights, and challenge platform rules. Not all secrets can be detected by regular expressions.
- 3,085 Markdown image references handled as external links or missing-screenshot notes. The original ZIP contained no screenshot image files; no images were fabricated.
- 105 estimated reading hours. Time is approximate, derived from word count.
- Static site, topic packs loaded on demand, no hosted backend or automatic Notion synchronization.

The main portfolio's Earth hero and other content remain unchanged. The Writeups link points to the new library.
