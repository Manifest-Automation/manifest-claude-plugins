# Wrapping Examples

## JSX Text children

Before:
```jsx
<Text style={styles.title}>Welcome Back</Text>
```
After:
```jsx
<Text style={styles.title}>{i18n.t('Welcome Back')}</Text>
```

Before:
```jsx
<Text>Loading...</Text>
```
After:
```jsx
<Text>{i18n.t('Loading')}</Text>
```

## Alert.alert()

Before:
```jsx
Alert.alert('Error', 'Failed to load data')
```
After:
```jsx
Alert.alert(i18n.t('Error'), i18n.t('Failed to load data'))
```

Before:
```jsx
Alert.alert('Operation Failed', 'Voice Session not available', [
  { text: 'Close' },
])
```
After:
```jsx
Alert.alert(i18n.t('Operation Failed'), i18n.t('Voice Session not available'), [
  { text: i18n.t('Close') },
])
```

## String props

Before:
```jsx
<TextInput placeholder="Enter your name" />
```
After:
```jsx
<TextInput placeholder={i18n.t('Enter Your Name')} />
```

Before:
```jsx
<Button title="Submit" />
```
After:
```jsx
<Button title={i18n.t('Submit')} />
```

## accessibilityLabel

Before:
```jsx
<TouchableOpacity accessibilityLabel="Close button">
```
After:
```jsx
<TouchableOpacity accessibilityLabel={i18n.t('Close Button')}>
```

## String with interpolation

Before:
```jsx
<Text>{`You have ${count} messages`}</Text>
```
After:
```jsx
<Text>{i18n.t('You have %{count} messages', { count: count })}</Text>
```

## String with .toUpperCase()

Before:
```jsx
<Text>{'Continue'.toUpperCase()}</Text>
```
After:
```jsx
<Text>{i18n.t('Continue').toUpperCase()}</Text>
```

## Conditional string

Before:
```jsx
<Text>{isLoggedIn ? 'Welcome Back' : 'Please Sign In'}</Text>
```
After:
```jsx
<Text>{isLoggedIn ? i18n.t('Welcome Back') : i18n.t('Please Sign In')}</Text>
```

## Variable assignment used in JSX

Before:
```jsx
const subtitle = 'Questions trending in our community';
// ... later
<Text style={styles.subtitle}>{subtitle}</Text>
```
After:
```jsx
const subtitle = i18n.t('Questions trending in our community');
// ... later
<Text style={styles.subtitle}>{subtitle}</Text>
```
