# Bitrix Nav

Keyboard shortcuts for navigating Bitrix24 chats faster.

![Bitrix Nav Banner](public/banner-1280x240.png)

## Features

- Open a command bar to search recent chats
- Navigate to the next or previous chat in the recent list
- Focus the message textarea with a shortcut
- Uses the Bitrix recent chat sidebar as the source of truth
- Preserves chat order as shown in the Bitrix UI
- Supports cached recent chats through extension storage

## Shortcuts

- `Ctrl/Cmd + K`: Open/close command bar
- `Ctrl/Cmd + ]`: Go to next chat
- `Ctrl/Cmd + [`: Go to previous chat
- `Ctrl/Cmd + Shift + L`: Focus message input
- `Esc`: Close command bar

## Development

Install dependencies:

```bash
pnpm install
```

Run in Chrome:
```bash
pnpm wxt -b chrome
```

Run in Firefox:
```bash
pnpm wxt -b firefox
```

## Regression tests

Run `pnpm test` with Chromium or Chrome installed (`CHROME_BIN` can override the executable). Tests exercise real DOM fixtures for the old and current Bitrix markup without accessing a portal. Run `pnpm check` for the full TypeScript check.

## Build

Build for Chrome:
```bash
pnpm wxt build -b chrome
```

Build for Firefox:
```bash
pnpm wxt build -b firefox
```

Create distributable ZIPs:
```bash
pnpm wxt zip -b chrome --mv3
pnpm wxt zip -b firefox --mv3
```

## Notes

- Chat data is read from the visible recent chat sidebar
- Cached entries are scoped to the portal origin and expire after 10 minutes; the live sidebar, even when empty, is authoritative
- Chat selection uses exact dialog IDs; avatars and titles support both old and current markup
- No external backend is required


## Supported Pages

- `https://*.bitrix24.com.br/online*`

## Privacy

[PRIVACY](PRIVACY.md)

## License

MIT
