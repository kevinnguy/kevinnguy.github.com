# Project pages

How project and post pages on kevinnguy.com work, standardized
2027-01-01 from the tinycli page, which is the reference instance.

## The pattern

The Markdown file in the project repo is the source of truth. The
page on this site is a shell that fetches that Markdown at load and
renders it in the site themes. Editing the Markdown and pushing it
to the project repo updates the page. No site push is needed for
content changes.

- Project repo holds `<slug>.md` in its root, for example
  `kevinnguy/tinycli` holds `tinycli.md`.
- This repo holds `<slug>.html` in its root, for example
  `tinycli.html`, copied from `templates/project-page.html`.
- The shell fetches
  `https://raw.githubusercontent.com/kevinnguy/<repo>/main/<slug>.md`
  and renders it with `js/md-page.js` and `css/md-page.css`, shared
  by every project page. Fix the parser or styles once and every
  page benefits.
- The homepage Projects section links to the page with a featured
  box, the same treatment as the sourdough calculator.

Per-page config lives on the `#content` element as data attributes:
`data-md-source` (raw Markdown URL), `data-md-fallback`
(human-readable URL for the error and noscript states),
`data-md-title`, and optionally `data-md-known-ids` (a JSON map of
heading slug to anchor id, to preserve anchors from an earlier
version of a page) and `data-md-featured-link` (a regex; a paragraph
that is only a link matching it, usually the repo link, becomes the
featured box inside the article). You fill these in when you copy the template.

## Adding a project or post

1. Write `<slug>.md` in the project repo root and push it there.
   Start with an `#` title, an italic mirror note linking back to
   `https://kevinnguy.com/<slug>.html`, a one or two sentence
   tagline paragraph, and a lone repo link paragraph if you want
   the featured box treatment. Use `##` for sections and `###` for
   subsections; the table of contents is generated from them.
2. Copy `templates/project-page.html` to `<slug>.html` and fill in
   the placeholders: `{{SLUG}}`, `{{TITLE}}`, `{{DESCRIPTION}}`
   (one or two sentences for search and sharing), `{{MD_URL}}`
   (the raw Markdown URL), `{{FALLBACK_URL}}` and
   `{{FALLBACK_LABEL}}` (the human-readable GitHub URL and its
   label), `{{FEATURED_LINK_PATTERN}}` (a regex matching the repo
   link, usually `github\\.com/kevinnguy/<repo>`), and the
   `{{STYLE_CSS_V}}` / `{{MD_CSS_V}}` / `{{MD_JS_V}}` cache-bust
   versions, copied from an existing project page such as
   `tinycli.html` so every page references the same asset
   versions. No build step and no scripts; the HTML file is the
   page, and it renders exactly like `tinycli.html`.
3. Add the featured box to the Projects section of `index.html`,
   following the existing featured links:

   ```html
   <a href="/<slug>.html" class="featured-link"><slug> — <short description></a>
   ```

4. Preview locally in all four themes and at mobile width, then
   push `<slug>.html` (and `index.html` if the featured box was
   added). The Markdown itself is never copied into this repo.

## Markdown the renderer supports

Headings, paragraphs, bold, italic, strikethrough, inline code,
links, images, ordered and unordered lists (one nesting level,
with continuation lines), tables (first column renders as row
headers), fenced code blocks, blockquotes, and horizontal rules.
Source HTML is escaped and link URLs are scheme-checked, so
Markdown edits cannot inject markup. Anything outside that list
renders as plain text, so keep project Markdown inside it.

The first italic-only paragraph renders as a muted note, the first
plain paragraph as the tagline, and a lone repo-link paragraph as
the featured box. That is the article shape the tinycli page uses;
following it keeps every project page consistent.

## Caveats

- raw.githubusercontent.com caches for about five minutes, so a
  Markdown edit can take a few minutes to appear on the page even
  though the fetch uses `cache: "no-cache"`.
- Content is not in the HTML. Search engines and no-JS readers get
  the shell, the meta and Open Graph tags in the head, and a
  fallback link to the Markdown on GitHub. That is the trade for
  single-source editing; the description in the page head
  is what search results and share previews show.
- The shared assets are cache-busted with `?v=<unix timestamp>`
  like the main stylesheet. When `js/md-page.js` or
  `css/md-page.css` changes, bump the `?v=` value in every project
  page (grep for the asset name). New pages copy the version
  already referenced by existing pages so they match.
- Anchor ids are slugified headings, so renaming a heading breaks
  old links to it. Use `data-md-known-ids` on the page to pin an
  old anchor if that matters.

## Reference instance

tinycli: `tinycli.md` in kevinnguy/tinycli, `tinycli.html` here,
featured box in Projects. It also carries a `data-md-known-ids`
map preserving the anchors from its first static version.
