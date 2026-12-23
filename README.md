# The County Review — automatic homepage and sitemap

This Cloudflare Pages project scans every `index.html` inside the `articles/` folder whenever it builds. It then:

- Copies your article folders into the deployment output.
- Generates the homepage at `dist/index.html`.
- Generates a valid `dist/sitemap.xml`.
- Generates `dist/robots.txt`.

## Folder structure

```text
the-county-review/
├── articles/
│   ├── audifort-reviews/
│   │   └── index.html
│   ├── joint-genesis-reviews/
│   │   └── index.html
│   └── another-review/
│       └── index.html
├── public/
│   └── (optional images, CSS, fonts, etc.)
├── scripts/
│   └── build.mjs
├── package.json
└── README.md
```

You can nest article folders more deeply. For example,
`articles/health/supplements/audifort/index.html` is published at
`https://thecountyreview.pages.dev/health/supplements/audifort/`.

## Add an article

1. Create a new folder inside `articles/`.
2. Put the article's `index.html` inside that folder.
3. Commit/push the change, or upload the updated project to your Git-connected Pages deployment.
4. Cloudflare runs the build. The homepage and sitemap are regenerated automatically.

For best homepage titles and descriptions, include these in each article's `<head>`:

```html
<title>Audifort Reviews 2026: ...</title>
<meta name="description" content="A short description of the article.">
```

The build script uses `og:title`, then the first `<h1>`, then `<title>` for the card title. It uses the meta description or Open Graph description for the summary.

## Cloudflare Pages settings

In **Workers & Pages → your Pages project → Settings → Builds & deployments**, set:

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Root directory:** `/` (the repository root)

Use the Node.js version supported by your Cloudflare Pages build environment. No framework preset is required.

Set the environment variable `SITE_URL` to `https://thecountyreview.pages.dev` if you later use a custom domain. The script defaults to the current Pages URL.

## Important limitation

This is build-time automation, not a live directory listing. Cloudflare Pages static hosting cannot notice a file added to an already-deployed static site. A new article appears after the updated project is deployed and the build completes.

If you currently upload individual HTML files directly to the Pages dashboard, switch to a Git-connected project or another workflow that runs `npm run build` before deployment. A direct static upload will not run this script.

## Preserve your current article design

Put each existing article's complete HTML file at the matching path under `articles/<article-slug>/index.html`. The build copies article files unchanged; it does not rewrite their content. Put shared images, stylesheets, scripts, and other assets in `public/` (or keep relative assets alongside the article in its folder).
