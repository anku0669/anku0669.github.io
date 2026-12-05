# Fieldnotes — writeup publishing

The dedicated [Fieldnotes library](https://anku0669.github.io/writeups/) is a static publication. The main portfolio contains a single Writeups navigation link.

## Initial publication
Extract the prepared publishing package supplied in the conversation. Review its content and source rights. Upload all 13 JSON files from its upload/ folder to [writeups/data](https://github.com/anku0669/anku0669.github.io/upload/main/writeups/data), replacing existing files if required, in one commit to main. Do not upload the original unscreened ZIP. Check the [Pages workflow](https://github.com/anku0669/anku0669.github.io/actions).

The catalogue is fetched first; topic packs load on demand. Each article has a shareable URL /writeups/?article=SLUG. The installation screen can also preview the local JSON files without publishing.

## Add articles later
Keep build_library.py and the current upload/ folder together. In Terminal:
```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install "mistune>=3,<4" "bleach>=6,<7" "beautifulsoup4>=4,<5"
python3 build_library.py --merge new-writeup.md
```
Pass multiple Markdown files or a directory to add in bulk. Upload the regenerated 13 JSON files to the same folder. To rebuild from a full archive, pass the ZIP without --merge. Preserve stable source filenames to preserve article URLs.

The compiler organizes topics, estimates reading time, preserves explicit author attribution and dates, renders Markdown, and redacts recognizable credential/flag patterns. Review for other secrets, active challenge answers and publication permission before upload. External copied material and current Advent of Cyber 2026 entries identified during processing are reference-only. Missing screenshots are noted or linked. No automatic Notion sync or server-side CMS is included; saved articles and theme are local to the reader's browser.
