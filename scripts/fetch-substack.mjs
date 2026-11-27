// Pulls the latest posts from the Substack RSS feed into assets/data/posts.json,
// which assets/js/blog.js shows on the Blog page.
//
// The Substack address comes from the data-substack="..." attribute in blog.html,
// so that's the only place to change it.
//
// Runs automatically in .github/workflows/deploy.yml (on every push and once a day).
// To refresh locally:  node scripts/fetch-substack.mjs
// Needs Node 18+ (for fetch). No dependencies.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outFile = path.join(root, 'assets', 'data', 'posts.json');
const MAX_POSTS = 10;
const EXCERPT_LENGTH = 220;

const blogHtml = await readFile(path.join(root, 'blog.html'), 'utf8');
const match = blogHtml.match(/data-substack="([^"]+)"/);
if (!match || !/^https:\/\//.test(match[1])) {
  console.error('No data-substack="https://..." address found in blog.html.');
  process.exit(1);
}
const substack = match[1].replace(/\/+$/, '');
if (/YOUR-NAME/i.test(substack)) {
  console.log('blog.html still has the placeholder Substack address; skipping.');
  process.exit(0);
}
const feedUrl = substack + '/feed';

let res;
try {
  res = await fetch(feedUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; pixelthesprite-site-builder; +https://pixelthesprite.github.io)',
      Accept: 'application/rss+xml, application/xml;q=0.9, */*;q=0.8',
    },
  });
} catch (err) {
  skip(`Could not reach ${feedUrl} (${err.message}).`);
}
if (!res.ok) skip(`Could not fetch ${feedUrl}: HTTP ${res.status}.`);

const xml = await res.text();

const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
  .slice(0, MAX_POSTS)
  .map(([, item]) => {
    const link = tag(item, 'link');
    const date = new Date(tag(item, 'pubDate'));
    const cover = (item.match(/<enclosure[^>]*url="([^"]+)"[^>]*type="image\//) || [])[1] || '';
    let excerpt = plainText(tag(item, 'description'));
    if (!excerpt) excerpt = shorten(plainText(tag(item, 'content:encoded')));
    return {
      title: plainText(tag(item, 'title')),
      link: /^https:\/\//.test(link) ? link : substack,
      date: isNaN(date) ? '' : date.toISOString(),
      excerpt: shorten(excerpt),
      cover: /^https:\/\//.test(cover) ? decode(cover) : '',
    };
  })
  .filter((post) => post.title);

if (!posts.length) skip(`${feedUrl} returned no posts (possibly a bot-check page).`);
await writeFile(outFile, JSON.stringify({ substack, updated: new Date().toISOString(), posts }, null, 2) + '\n');
console.log(`Saved ${posts.length} post(s) from ${feedUrl}`);

// ---------- helpers ----------

function tag(xmlText, name) {
  const m = xmlText.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  if (!m) return '';
  return m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').trim();
}

function decode(text) {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// Strips any HTML so the page only ever shows plain text.
function plainText(text) {
  return decode(decode(text).replace(/<[^>]*>/g, ' ')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function shorten(text) {
  if (text.length <= EXCERPT_LENGTH) return text;
  return text.slice(0, EXCERPT_LENGTH).replace(/\s+\S*$/, '') + '…';
}

// Leaves posts.json as-is and exits cleanly, so a Substack outage or block never fails the deploy.
function skip(reason) {
  console.log(`::warning title=Substack feed skipped::${reason} Keeping the existing posts.json.`);
  process.exit(0);
}
