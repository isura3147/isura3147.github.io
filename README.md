# Personal site

One home page and one page per article. Plain HTML and CSS. The pages carry no JavaScript and use no framework.

## How it is put together

| Path | What it is |
|------|------------|
| `src/index.html` | The home page. Edit your words here. |
| `src/article.html` | The frame every article page uses. |
| `src/assets/style.css` | All the styling. |
| `articles/*.md` | Your articles, one Markdown file each. |
| `build.js` | Turns the above into the finished site in `dist/`. |

`build.js` is about 200 lines of plain JavaScript. It runs on your machine and on GitHub, never in the reader's browser. It uses one library, `marked`, to turn Markdown into HTML.

## See the site on your machine

```sh
npm install
npm run dev
```

Open http://localhost:4400. The page rebuilds when you save a file; refresh the browser to see it. Drafts show here and never on the public site.

## Write an article

Add a file to `articles/`. The file name becomes the address: `my-first-post.md` is served at `/articles/my-first-post/`.

```md
---
title: The title readers see
description: One sentence for search engines and link previews.
date: 2026-12-04
---

Your text, in Markdown.
```

Optional details:

- `draft: true` keeps the article off the public site while you write.
- `medium: https://...` or `hashnode: https://...` adds "Also on Medium" under the title.

A file with details but no text is only a link: it shows in the list and opens the outside copy.

## Change the home page

Edit `src/index.html`.

- Your photo is `src/assets/photo.jpg`: a 320 px square with no hidden details in the file. To change it, replace that file. Without it the page shows your initials.
- Work: one `<li>` per job, newest first. A company icon is a small image in `src/assets/`.
- To hold a spot for words you have not written yet, wrap them in `<span class="todo">…</span>`. They show highlighted, and the site refuses to publish until they are gone.
- The site is always light. The colours are the first lines of `src/assets/style.css`.

## Publish

Push to `main`. GitHub runs `node build.js --strict` and publishes `dist/`.

`--strict` stops the publish while a placeholder is still on the home page. Check before you push:

```sh
npm run check
```

One-time setup on GitHub: **Settings → Pages → Source → GitHub Actions**.

This repo pushes through the SSH address `git@github-personal:…`. That address uses a deploy key, which can write to this one repo and nothing else.

If the address of the site changes, update `SITE_URL` at the top of `build.js`.
