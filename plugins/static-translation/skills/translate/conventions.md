# Translation Conventions

## Key naming rules

1. **Capitalized, space-separated words**: `'Welcome Message'`, `'Daily Prayer Summary'`
2. **No punctuation** in the key: remove `.!?,'":;`
3. **First letter of each word capitalized**: `'Enter Your Email Address'`
4. **Short strings**: Use the string itself (cleaned of punctuation) as the key
   - `"Loading..."` → key `'Loading'`
   - `"Send"` → key `'Send'`
5. **Long strings**: Remove trailing punctuation only
   - `"Please verify your email before logging in."` → key `'Please verify your email before logging in'`
6. **Interpolation**: Convert JS template `${var}` to i18n-js `%{var}` syntax
   - `i18n.t('You have %{count} messages', { count: count })`

## Invalid key examples

| Invalid | Why | Fix |
|---------|-----|-----|
| `'welcome.message'` | Contains period | `'Welcome Message'` |
| `'ask a question'` | Starts lowercase | `'Ask a Question'` |
| `'What's new?'` | Contains `'` and `?` | `'Whats New'` |
| `'login-button'` | Not space-separated | `'Login Button'` |

## Import path by file depth

The import is always relative from the file to the project root `locales/` directory.

| File location | Import statement |
|--------------|-----------------|
| `src/views/*.js` | `import i18n from '../../locales';` |
| `src/components/*.js` | `import i18n from '../../locales';` |
| `src/services/*.js` | `import i18n from '../../locales';` |
| `src/hooks/*.js` | `import i18n from '../../locales';` |
| `src/utils/*.js` | `import i18n from '../../locales';` |
| `src/navigation/*.js` | `import i18n from '../../locales';` |
| `src/components/chat/*.js` | `import i18n from '../../../locales';` |
| `src/components/common/*.js` | `import i18n from '../../../locales';` |
| `src/components/auth/*.js` | `import i18n from '../../../locales';` |
| `src/components/*/subdir/*.js` | `import i18n from '../../../../locales';` |
| `src/navigation/navigators/*.js` | `import i18n from '../../../locales';` |

**Rule**: Count directory levels from file to project root, then append `locales`. Place the import after external libraries, before local components.

## Google Sheet reference

- **Spreadsheet ID**: `1dYLgVdXLnCwbCBNz5Jfpct18FIpMQpD2pkz8EAI6mpw`
- **Worksheet**: `App Strings GPT`
- **Column A**: `message_id` (the translation key)
- **Column B**: `en` (English source text = the key itself)
- **Columns C+**: Language codes (pt, es, ar, ca, zh, hr, cs, da, nl, fi, fr, de, el, he, hi, hu, id, it, ja, ko, ms, no, pl, ro, ru, sk, sv, th, tr, uk, vi)
- **Service account file**: `bible-chat-33507-f06de0f813b1.json` at project root
