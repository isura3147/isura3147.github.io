// Builds the site: src/ + articles/  ->  dist/
//
//   node build.js            build what the public will see
//   node build.js --drafts   also include articles marked "draft: true"
//   node build.js --strict   stop with an error if a placeholder is left (used when publishing)
//   node build.js --serve    after building, serve dist/ at http://localhost:4400
//
// The whole site is plain HTML and CSS. This script does three jobs:
//   1. copies the files in src/ to dist/
//   2. turns each Markdown file in articles/ into its own HTML page
//   3. writes the list of articles into the home page

import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const SITE_URL = 'https://isura3147.github.io';   // no slash at the end
const NAME = 'Isura Rajapakse';
const OUTSIDE = { medium: 'Medium', hashnode: 'Hashnode' };   // places an article can also live
const PORT = 4400;

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const ARTICLES = path.join(ROOT, 'articles');
const OUT = path.join(ROOT, 'dist');
const flags = new Set(process.argv.slice(2));

// ---------- small helpers ----------

const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Links that leave the site open in a new tab. Links to this site stay in the same tab.
const NEW_TAB = ' target="_blank" rel="noopener"';
const openOutsideLinksInNewTab = (html) =>
  html.replace(/<a href="(https?:\/\/[^"]+)"/g, (link, address) =>
    address.startsWith(SITE_URL) ? link : link + NEW_TAB);

// Swap every {{name}} in a template for its value.
const fill = (template, values) =>
  template.replace(/\{\{(\w+)\}\}/g, (whole, name) => (name in values ? values[name] : whole));

const monthYear = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });   // same short month as the lists

// ---------- reading one article ----------

// An article file starts with a block of details between two --- lines, then the text:
//
//   ---
//   title: The title readers see
//   description: One sentence for search engines and link previews.
//   date: 2026-12-04
//   ---
//
// Optional details: "draft: true", and "medium:" or "hashnode:" with the address of a copy.
// A file with details but no text is listed on the home page and links to its outside copy.
function readArticle(slug, source) {
  const match = source.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error(`articles/${slug}.md must start with a block of details between two --- lines`);

  const details = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const colon = line.indexOf(':');
    if (colon === -1) throw new Error(`articles/${slug}.md: this line needs a "name: value" shape: ${line}`);
    details[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }

  for (const needed of ['title', 'date']) {
    if (!details[needed]) throw new Error(`articles/${slug}.md is missing "${needed}:"`);
  }
  const date = new Date(`${details.date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(details.date) || Number.isNaN(date.getTime())) {
    throw new Error(`articles/${slug}.md: write the date as year-month-day, for example 2026-12-04`);
  }

  const text = match[2].trim();
  const copies = Object.keys(OUTSIDE)
    .filter((key) => details[key])
    .map((key) => ({ label: OUTSIDE[key], href: details[key] }));
  if (!text && copies.length === 0) {
    throw new Error(`articles/${slug}.md has no text and no "medium:" or "hashnode:" address`);
  }

  return {
    slug,
    title: details.title,
    description: details.description || details.title,
    date,
    draft: details.draft === 'true',
    copies,
    text,
    minutes: Math.max(1, Math.round(text.split(/\s+/).length / 220)),
  };
}

// ---------- the build ----------

async function build() {
  await rm(OUT, { recursive: true, force: true });
  await cp(SRC, OUT, { recursive: true });
  await rm(path.join(OUT, 'article.html'));   // a template, not a page

  // 1. Read the articles, newest first.
  const files = existsSync(ARTICLES) ? (await readdir(ARTICLES)).filter((file) => file.endsWith('.md')) : [];
  const articles = [];
  for (const file of files) {
    const article = readArticle(file.slice(0, -3), await readFile(path.join(ARTICLES, file), 'utf8'));
    if (!article.draft || flags.has('--drafts')) articles.push(article);
  }
  articles.sort((a, b) => b.date - a.date);

  // 2. One page per article that has text.
  const template = await readFile(path.join(SRC, 'article.html'), 'utf8');
  for (const article of articles.filter((a) => a.text)) {
    const also = article.copies
      .map((copy) => `<a href="${escapeHtml(copy.href)}"${NEW_TAB}>${copy.label}</a>`)
      .join(' and ');
    const page = fill(template, {
      title: escapeHtml(article.title),
      description: escapeHtml(article.description),
      url: `${SITE_URL}/articles/${article.slug}/`,
      date_iso: article.date.toISOString().slice(0, 10),
      date: fullDate.format(article.date),
      minutes: article.minutes,
      also: also ? `. Also on ${also}.` : '',
      content: openOutsideLinksInNewTab(marked.parse(article.text)),
    });
    await mkdir(path.join(OUT, 'articles', article.slug), { recursive: true });
    await writeFile(path.join(OUT, 'articles', article.slug, 'index.html'), page);
  }

  // 3. The home page: the article list and the photo.
  const rows = articles.map((article) => {
    const when = monthYear.format(article.date);
    const draft = article.draft ? ' (draft)' : '';
    return article.text
      ? `<li><a href="articles/${article.slug}/">${escapeHtml(article.title)}</a><span class="when">${when}${draft}</span></li>`
      : `<li><a href="${escapeHtml(article.copies[0].href)}"${NEW_TAB}>${escapeHtml(article.title)}</a><span class="when">${article.copies[0].label}, ${when}${draft}</span></li>`;
  });
  if (rows.length === 0) rows.push('<li class="empty">Nothing here yet. The first article is on its way.</li>');

  // Drop a photo at src/assets/photo.jpg (or .png, .webp) and it replaces the initials.
  const photo = ['photo.jpg', 'photo.jpeg', 'photo.png', 'photo.webp'].find((file) => existsSync(path.join(SRC, 'assets', file)));
  const initials = NAME.split(' ').map((word) => word[0]).join('');
  const avatar = photo
    ? `<img class="avatar" src="assets/${photo}" alt="${NAME}" width="72" height="72">`
    : `<div class="avatar" aria-hidden="true">${initials}</div>`;

  const home = fill(await readFile(path.join(SRC, 'index.html'), 'utf8'), {
    site: SITE_URL,
    avatar,
    articles: rows.join('\n    '),
  });
  await writeFile(path.join(OUT, 'index.html'), home);

  // 4. Placeholders must not reach the public.
  const left = [...home.matchAll(/class="todo">([^<]*)</g)].map((found) => found[1]);
  console.log(`Built ${articles.filter((a) => a.text).length} article page(s) and the home page into dist/`);
  if (left.length > 0) {
    console.log(`\nPlaceholders still in src/index.html: ${left.join(' | ')}`);
    if (flags.has('--strict')) {
      console.error('Stopped: replace or delete them before publishing.');
      process.exit(1);
    }
  }
}

// ---------- a tiny preview server ----------

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function serve() {
  createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    let file = path.join(OUT, decodeURIComponent(pathname));
    if (!file.startsWith(OUT)) file = OUT;   // never read outside dist/

    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) {
        response.writeHead(301, { location: `${pathname}/` }).end();   // as GitHub Pages does
        return;
      }
      file = path.join(file, 'index.html');
    }

    try {
      const body = await readFile(file);
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      response.writeHead(404, { 'content-type': TYPES['.html'] }).end(await readFile(path.join(OUT, '404.html')));
    }
  }).listen(PORT, '127.0.0.1', () => console.log(`\nPreview: http://localhost:${PORT}`));
}

try {
  await build();
} catch (error) {
  // Show the plain reason, not a wall of code. Fix the file and run again.
  console.error(`\nCould not build: ${error.message}`);
  process.exit(1);
}
if (flags.has('--serve')) serve();
