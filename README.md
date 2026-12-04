# Claude Wrapped

<p align="center">
  <a href="https://github.com/baihufox3210/claude-wrapped/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/baihufox3210/claude-wrapped/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://react.dev/"><img alt="React 18" src="https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white"></a>
  <a href="https://vite.dev/"><img alt="Vite 5" src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white"></a>
  <a href="https://developer.mozilla.org/docs/Web/JavaScript"><img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-language-F7DF1E?logo=javascript&logoColor=black"></a>
  <a href="https://www.docker.com/"><img alt="Docker" src="https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-green.svg"></a>
</p>

Create a year-in-review from your Claude Code usage. Select your local `~/.claude/projects` folder to view stats and create shareable images. All data is processed in your browser.

## Features

- Usage stats, token counts, estimated costs, and activity charts.
- Share images in story, square, and wide formats.
- Light and dark themes.
- Your conversation files are never uploaded.

## Run locally

Requires Node.js 22 or compatible.

```sh
npm ci
npm run dev
```

## Docker

```sh
docker build -t claude-wrapped .
docker run -d --name claude-wrapped --restart unless-stopped -p 8080:80 claude-wrapped
```

The app will be available on port `8080`. Use a reverse proxy for HTTPS.

## License

MIT. See [LICENSE](LICENSE).
