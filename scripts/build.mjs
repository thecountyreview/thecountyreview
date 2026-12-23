import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ARTICLES_DIR = path.join(ROOT, "articles");
const PUBLIC_DIR = path.join(ROOT, "public");
const DIST_DIR = path.join(ROOT, "dist");
const SITE_URL = (process.env.SITE_URL || "https://thecountyreview.pages.dev").replace(/\/+$/, "");

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (entry.isFile() && entry.name.toLowerCase() === "index.html") found.push(full);
  }
  return found;
}

function readMeta(html, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta\\s+[^>]*name=["']${escaped}["'][^>]*content=["']([^"']*)["'][^>]*>`, "i"),
    new RegExp(`<meta\\s+[^>]*content=["']([^"']*)["'][^>]*name=["']${escaped}["'][^>]*>`, "i")
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match) return decodeEntities(match[1].trim());
  }
  return "";
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

function stripHtml(value) {
  return decodeEntities(value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}

function getTitle(html, fallback) {
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return stripHtml(readMeta(html, "og:title") || (h1 && h1[1]) || (title && title[1]) || fallback);
}

function getDescription(html, title) {
  return stripHtml(
    readMeta(html, "description") ||
    readMeta(html, "og:description") ||
    title
  );
}

function copyDirectory(source, destination) {
  if (!fs.existsSync(source)) return;
  fs.cpSync(source, destination, { recursive: true });
}

fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(DIST_DIR, { recursive: true });
copyDirectory(PUBLIC_DIR, DIST_DIR);
copyDirectory(ARTICLES_DIR, DIST_DIR);

const articleFiles = walk(ARTICLES_DIR).sort((a, b) => a.localeCompare(b));
const articles = articleFiles.map(file => {
  const relative = path.relative(ARTICLES_DIR, path.dirname(file)).split(path.sep).join("/");
  const urlPath = relative ? `/articles/${relative}/` : "/articles/";
  const html = fs.readFileSync(file, "utf8");
  const fallback = relative.split("/").filter(Boolean).pop()?.replace(/[-_]/g, " ") || "Articles";
  const title = getTitle(html, fallback);
  const description = getDescription(html, title);
  const lastmod = fs.statSync(file).mtime.toISOString().slice(0, 10);
  return { title, description, url: `${SITE_URL}${urlPath}`, urlPath, lastmod };
});

const cards = articles.map(article => `
  <article class="article-card">
    <h2><a href="${escapeHtml(article.urlPath)}">${escapeHtml(article.title)}</a></h2>
    <p>${escapeHtml(article.description)}</p>
    <a class="read-more" href="${escapeHtml(article.urlPath)}">Read article →</a>
  </article>
`).join("\n");

const homepage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Independent product reviews, consumer research, and practical buying insights from The County Review.">
  <title>The County Review | Reviews and Consumer Research</title>
  <link rel="sitemap" type="application/xml" href="/sitemap.xml">
  <style>
    :root{color-scheme:light;--ink:#20252b;--muted:#65717d;--line:#e4e8ec;--paper:#fff;--soft:#f5f7f8;--accent:#245b79}
    *{box-sizing:border-box}body{margin:0;background:var(--soft);color:var(--ink);font:16px/1.65 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
    header{background:#fff;border-bottom:1px solid var(--line)}.wrap{width:min(1040px,calc(100% - 36px));margin:auto}
    .brand{padding:34px 0 28px}.brand a{color:var(--ink);font-size:clamp(28px,4vw,38px);font-weight:800;letter-spacing:-1.2px;text-decoration:none}
    .brand p{margin:4px 0 0;color:var(--muted)}main{padding:42px 0 70px}
    .intro{margin-bottom:28px}.intro h1{font-size:clamp(25px,3vw,34px);line-height:1.2;margin:0 0 8px}.intro p{margin:0;color:var(--muted)}
    .article-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:18px}
    .article-card{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:22px;display:flex;flex-direction:column;min-height:190px}
    .article-card h2{font-size:20px;line-height:1.35;margin:0 0 10px}.article-card h2 a{color:var(--ink);text-decoration:none}.article-card h2 a:hover,.read-more:hover{ text-decoration:underline}
    .article-card p{color:var(--muted);margin:0 0 18px}.read-more{margin-top:auto;color:var(--accent);font-weight:700;text-decoration:none}
    .empty{background:#fff;border:1px dashed #cbd3da;border-radius:12px;padding:24px;color:var(--muted)}
    footer{border-top:1px solid var(--line);background:#fff;color:var(--muted);padding:22px 0;font-size:14px}
  </style>
</head>
<body>
  <header><div class="wrap brand"><a href="/">The County Review</a><p>Independent reviews and consumer research</p></div></header>
  <main class="wrap">
    <section class="intro"><h1>Latest Articles</h1><p>Browse our published reviews and research.</p></section>
    ${articles.length ? `<section class="article-grid" aria-label="Published articles">${cards}</section>` : `<p class="empty">No articles have been published yet. Add an article folder containing an index.html file inside the articles folder, then deploy again.</p>`}
  </main>
  <footer><div class="wrap">© ${new Date().getFullYear()} The County Review</div></footer>
</body>
</html>`;

fs.writeFileSync(path.join(DIST_DIR, "index.html"), homepage, "utf8");

const sitemapEntries = [
  `  <url>\n    <loc>${SITE_URL}/</loc>\n  </url>`,
  ...articles.map(article =>
    `  <url>\n    <loc>${escapeHtml(article.url)}</loc>\n    <lastmod>${article.lastmod}</lastmod>\n  </url>`
  )
].join("\n");

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`;
fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), sitemap, "utf8");

const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;
fs.writeFileSync(path.join(DIST_DIR, "robots.txt"), robots, "utf8");

console.log(`Build complete: ${articles.length} article(s) discovered.`);
console.log(`Output directory: ${DIST_DIR}`);
