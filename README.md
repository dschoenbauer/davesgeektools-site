# davesgeektools-site

The root of [davesgeektools.com](https://davesgeektools.com): the landing page, `ads.txt`, `robots.txt`, the sitemap index, and the routing to each product's own Netlify site. Static HTML and CSS with no build step. Product code stays in its own repo.

| Path | Served from |
|---|---|
| `/` | this repo, `public/` |
| `/hq/` | `dgt-hq` (HeroQuest Player Companion) |
| `/scavenger-hunt/` | `dgt-scavenger-hunt` (Scavenger Hunt Builder) |

## Work on it

```
npm install
npx playwright install chromium
npm run dev            # http://localhost:4321 (pages only; redirects and headers need Netlify)
npm test               # page tests at desktop, phone and 320px, with axe, plus file checks
npm run check:routes   # checks every route on a live deploy
```

`check:routes` tests https://davesgeektools.com unless you name another deploy:

```
CHECK_ORIGIN=https://<deploy>.netlify.app npm run check:routes
```

In PowerShell: `$env:CHECK_ORIGIN = 'https://<deploy>.netlify.app'; npm run check:routes`

## Add a product

1. Add its proxy rule to the top group in `public/_redirects`.
2. Add its sitemap to `public/sitemap.xml`.
3. Turn its "Coming soon" entry in `public/index.html` into a card.
4. Update `e2e/` and `check/routes.spec.js` to match.

## Cutover

The domain is still served by the HeroQuest site. The steps, checks and rollback are in [the approved proposal on #1](https://github.com/dschoenbauer/davesgeektools-site/issues/1#issuecomment-7750771626). HeroQuest has to be live at `dgt-hq`, with its folders under `/hq/`, before this site takes over.

## Credits

Fonts: Caprasimo and Nunito Sans, both under the SIL Open Font License (`public/hub/fonts/`).
