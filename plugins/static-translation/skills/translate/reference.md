# String Detection Reference

## Strings to WRAP (user-visible text)

### JSX Text children
Plain string literals inside `<Text>`, `<Text ...>` components.
```jsx
<Text style={styles.title}>Welcome Back</Text>
<Text>Loading...</Text>
```

### Alert.alert() arguments
String literal arguments to Alert.alert().
```jsx
Alert.alert('Error', 'Failed to load data')
Alert.alert('Operation Failed', 'Voice Session not available', [{ text: 'Close' }])
```

### Text-display props
Props that render visible text to the user:
- `placeholder`
- `title`
- `label`
- `buttonText`
- `message`
- `description`
- `headerTitle`
- `tabBarLabel`
- `accessibilityLabel`

```jsx
placeholder="Enter your name"
title="Submit"
accessibilityLabel="Close button"
```

### String assignments rendered in JSX
Variables assigned string literals that are later rendered in UI.
```jsx
const errorMsg = 'Something went wrong';
// ... later used in <Text>{errorMsg}</Text>
```

## Strings to SKIP (not user-visible)

| Category | Examples |
|----------|----------|
| Already wrapped | `i18n.t('...')`, `i18n.translate('...')` |
| URLs/paths | `'https://...'`, `'../../locales'`, `require('./image.png')` |
| Route/screen names | `navigation.navigate('ScreenName')` |
| Style values | `'#FFFFFF'`, `'red'`, `'bold'`, `'center'` |
| Single chars/numbers/empty | `'+'`, `'-'`, `'/'`, `''`, `'1'` |
| Console/debug | `console.log('...')`, `console.error('...')` |
| Object keys/enums | `type: 'SOME_TYPE'`, `status: 'active'` |
| Event names | `'keyboardDidShow'`, `'press'`, `'scroll'` |
| Platform checks | `Platform.OS === 'ios'` |
| Icon names | `name="apple"`, `name="facebook"` |
| Analytics/tracking | Strings passed to analytics functions |
| Dev-only | Inside `__DEV__` blocks |
| Non-text props | `testID`, `nativeID`, `key`, `name` (navigation), `source` |
| Boolean-like | `'true'`, `'false'`, `'yes'`, `'no'` (lowercase) |
| Template literals (vars only) | `` `${variable}` `` |
| Regex patterns | `/pattern/g` |

## Decision heuristic

Ask: **"Would a non-English user see this string in the app UI?"**
- YES → wrap it
- NO (internal/technical) → skip it

## Regex patterns used by existing scripts

```javascript
/i18n\.t\s*\(\s*['"`]([^'"`]+)['"`]/g           // i18n.t('key')
/i18n\.translate\s*\(\s*['"`]([^'"`]+)['"`]/g   // i18n.translate('key')
/(?<![a-zA-Z])\.t\s*\(\s*['"`]([^'"`]+)['"`]/g  // .t('key') multiline
```

## Key format validation regex

```javascript
/[.!?,'":;]/.test(key)   // Detect punctuation (invalid if true)
/^[A-Z]/.test(key)       // Must start with capital letter
```
