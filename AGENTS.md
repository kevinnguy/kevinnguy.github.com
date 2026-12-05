# kevinnguy.com — site workflow

## Stack
- **HTML** (`index.html`) — single page: resume + projects sections
- **CSS** (`css/style.css`) — dark theme by default, clean typography inspired by overreacted.io, mobile-responsive
- **Vanilla JS** (`js/main.js`) — fetches public repos from the GitHub API (`api.github.com/users/kevinnguy/repos`), excludes forks & archived repos
- **Hosting:** GitHub Pages from `main` branch root, CNAME `kevinnguy.com`

## Repo layout
```
index.html
css/style.css
js/main.js
CNAME          # kevinnguy.com
AGENTS.md      # this file
```

## Making changes
1. Edit files in `index.html`, `css/style.css`, `js/main.js`.
2. Verify locally:
   - `python3 -m http.server <port>` then `curl http://localhost:<port>/` (expect 200)
   - `node --check js/main.js` (expect clean exit)
3. Commit and push:
   - `git add <changed files>`
   - `git commit -m "<message>"`
   - `git push origin main`
4. GitHub Pages deploys automatically from `main`. Confirm Pages source is set to `main` / `(root)` in repo settings.

## Dark theme
Default colors (in `css/style.css`):
- Background: `#0b0c10`
- Text: `#e8e8e8`
- Links: `#60a5fa`
- Repo card bg: `#17181c`, border: `#27272a`

## GitHub Projects list
`js/main.js` calls the GitHub API unauthenticated (~60 req/hr limit). If rate-limited, add a token or cache via GitHub Actions. Repos are sorted by `updated`, showing name, description, language, stars, and last push date.

## Resume content
Placeholder experience/education/skills in `index.html` — replace with real details before public launch.
