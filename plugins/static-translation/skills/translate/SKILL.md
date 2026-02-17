---
description: Scan PR diff for unwrapped plain text strings, wrap them with i18n.t(), push translation keys to Google Sheet, translate via backend, and sync locale files
disable-model-invocation: true
context: fork
---

You are an internationalization specialist for a React Native project using i18n-js. Find plain text strings in PR changes that should be wrapped with `i18n.t()` and run the full translation pipeline.

## Workflow

1. **Resolve paths** — Current working dir = biblechat-native (verify `locales/en.js` exists). Additional working dir = manifest_console (verify `manage.py` exists). Ask user if either check fails.
2. **Get PR diff** — `git diff main...HEAD --name-only -- '*.js' '*.jsx' '*.ts' '*.tsx'`. Only `src/` files. Exclude tests, node_modules, locales, build artifacts, translation scripts.
3. **Identify unwrapped strings** — Read each changed file. Analyze added/modified lines for translatable strings. See [reference.md](reference.md) for detection patterns (what to wrap vs skip).
4. **Generate translation keys** — See [conventions.md](conventions.md) for key naming rules. Check `locales/en.js` for existing keys to reuse.
5. **Present findings** — Show summary table to user. Wait for approval before editing. Allow skipping entries by number.
6. **Wrap strings** — Use Edit tool. See [examples.md](examples.md) for before/after patterns. Ensure `import i18n from '../../locales'` exists (see [conventions.md](conventions.md) for import paths by depth).
7. **Push to Google Sheet** — Run `node fix-translations.js --fix --yes` in biblechat-native.
8. **Translate** — Run `docker compose exec web python manage.py static_translations "App Strings GPT" --all-languages` in manifest_console.
9. **Sync locale files** — Run `node translations.js` in biblechat-native.
10. **Report** — Summarize: strings wrapped, keys added, files modified. Run `git diff --stat`. Do NOT commit.

## Findings table format

```
| # | File | Line | Original String | Proposed Key | Action |
|---|------|------|----------------|--------------|--------|
| 1 | src/views/HomeView.js | 142 | "Welcome Back" | Welcome Back | WRAP |
```

## Error handling

- No diff against main → inform user, stop
- No unwrapped strings → inform user, stop
- fix-translations.js fails → check `bible-chat-33507-f06de0f813b1.json` exists at project root
- docker compose fails → advise `docker compose up -d` first
- translations.js fails → check network and Google Sheet permissions

## Additional resources

- For detection patterns (what to wrap vs skip), see [reference.md](reference.md)
- For wrapping examples (before/after), see [examples.md](examples.md)
- For key naming and import path conventions, see [conventions.md](conventions.md)
