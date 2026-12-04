---
title: How articles work on this site
description: A draft that shows the format of an article file. Delete it whenever you like.
date: 2026-12-04
draft: true
---

This file is a draft. You see it with `npm run dev`. The public never does.

## Write an article

Add a Markdown file to the `articles/` folder. The file name becomes the address, so `my-first-post.md` is served at `/articles/my-first-post/`.

Start the file with a block of details:

```
---
title: The title readers see
description: One sentence for search engines and link previews.
date: 2026-12-04
---
```

Then write the article under it.

## Optional details

- `draft: true` keeps the article off the public site while you write.
- `medium: https://...` or `hashnode: https://...` adds "Also on Medium" under the title.

A file with details but no text is only a link. It shows in the list and opens the outside copy.

## What the text can hold

Plain paragraphs, **bold**, *italics*, [links](https://example.com) and `inline code` all work. So do lists and quotes:

> A quote looks like this.

```js
export function greet(name) {
  return `Hello, ${name}`;
}
```
