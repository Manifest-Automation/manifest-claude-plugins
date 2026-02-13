# Manifest Claude Plugins

Official Claude Code plugin marketplace for Manifest.

## Usage

### Add the marketplace

```shell
/plugin marketplace add manifest/manifest-claude-plugins
```

### Install a plugin

```shell
/plugin install review-plugin@manifest-plugins
```

## Available Plugins

| Plugin | Description |
|--------|-------------|
| `review-plugin` | Adds a `/review` skill for quick code reviews |

## Adding New Plugins

1. Create a new directory under `plugins/`
2. Add a `.claude-plugin/plugin.json` manifest
3. Add your skills, commands, agents, hooks, or MCP servers
4. Register the plugin in `.claude-plugin/marketplace.json`

## Structure

```
manifest-claude-plugins/
  .claude-plugin/
    marketplace.json        # Marketplace catalog
  plugins/
    review-plugin/
      .claude-plugin/
        plugin.json         # Plugin manifest
      skills/
        review/
          SKILL.md          # /review skill
```
