# New Tab Extension

A customizable new-tab page extension for Chromium and Firefox.

## Links

- Online demo: https://new-tab-gamma.vercel.app/
- Firefox Add-ons: https://addons.mozilla.org/zh-TW/firefox/addon/moranjianghe-s-new-tab/

## Features

- Multiple search engines support (Google, Bing, DuckDuckGo, etc.)
- A pure black background in system dark mode, including the Firefox history and bookmarks pages
- Google AI Mode, voice search, Google Lens, Gmail, and Images when a supported Google search URL is selected
- Customizable favorite websites and folder groups
- Configurable via YAML file
- Cross-browser internal URL compatibility (keep `chrome://` format in config)
  - Chromium: open `chrome://...` directly
  - Firefox: map selected `chrome://...` entries to extension pages and read data via extension APIs
- Refreshed design language with responsive layout and modal settings
- 3 locales: `zh-CN`, `zh-TW`, `en-US`

## Configuration

The extension uses a YAML configuration file to manage search engines and favorite sites.

Use HTTP or HTTPS search templates with `%s` where the encoded query should go. Without a placeholder, the query is appended to the template. The first engine is the default for each new tab. Refreshing the configuration preserves the current selection if its URL is still listed.

```yaml
searchEngines:
  - name: "Google"
    url: "https://www.google.com/search?q=%s"

favoriteSites:
  - name: "browser history"
    url: "chrome://history/"
  - name: "browser bookmarks"
    url: "chrome://bookmarks/"
  - name: "YouTube"
    url: "https://www.youtube.com"
```

## Google search

The Google layout matches the HTTPS `/search` endpoint on the [supported domains](src/utils/search.js), regardless of the display name. The [Google wordmark](https://commons.wikimedia.org/wiki/File:Google_2026_logo.svg) and toolbar icons are bundled locally. The engine picker stays on the left inside the search bar.

- Press Enter for a regular search. AI Mode sends the query to Google with `udm=50` or opens [Google AI Mode](https://www.google.com/ai) if the query is empty.
- The Lens button accepts an image URL or one image up to 20 MiB. Drag an image into the search bar or paste one with Ctrl+V (Cmd+V on macOS). The preview stays local until you submit it to [Google Lens](https://support.google.com/websearch/answer/1325808).
- The microphone starts a single voice search in browsers that support speech recognition. The browser may send audio to its recognition service. With an image attached, dictation fills the input and waits for you to submit.

## Firefox Compatibility Notes

- Keep `public/config.yaml` in Chrome URL style (`chrome://history/`, `chrome://bookmarks/`).
- Firefox blocks direct opening of many privileged `about:*` pages from extension scripts.
- To provide equivalent behavior, this project maps:
  - `chrome://history/` -> `firefox/history.html` (uses `history` API)
  - `chrome://bookmarks/` -> `firefox/bookmarks.html` (uses `bookmarks` API)
- Required Firefox permissions: `tabs`, `history`, `bookmarks`.

## Development

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Test search URLs and Google detection
npm test

# Build web app
npm run build

# Build Chromium extension package
npm run extension

# Build Firefox extension package
npm run extension:firefox
```

## Load Extension (Temporary)

Chromium:
1. Run `npm run extension`
2. Open extensions page and load unpacked `dist/`

Firefox:
1. Run `npm run extension:firefox`
2. Open `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on..." and choose `dist/manifest.json`

## Notes

- This repo currently uses build output (`dist/`) directly for local testing.
- If you build for both browsers, the latest command overwrites `dist/`.
