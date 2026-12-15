# CLAUDE.md

Guidance for Claude Code sessions working in this repo. It's also the hand-off from the PM session that ran the scavenger hunt project (Dec 2026).

## Project

`dschoenbauer/davesgeektools-site` is the new root site for **davesgeektools.com**. It's a small static hub that will own the domain and serve:
- the landing page, with one card per product;
- the sitewide `sitemap.xml`;
- the routing (Netlify `200` proxy rewrites) to each product's own Netlify site.

Product code stays in each product's repo.

The spec is **issue #1**: "Scaffold the davesgeektools.com root hub: landing page, sitemap, routing, and migration plan". Read it in full before doing anything. **It's proposal-first:** post the plan and the migration sequence as a comment on #1, then wait for David's OK before building.

Repo state at hand-off: one commit (README only). No stack, CI or Netlify site yet.

## The product family

| Product | Repo | Netlify site | Public path |
|---|---|---|---|
| HeroQuest Player Companion (HQ) | `dschoenbauer/HeroQuestPlayerCompanion` (local checkout: `../hqpa`) | `herosquestplayersheet` → `https://herosquestplayersheet.netlify.app`, which **owns davesgeektools.com today**. At cutover that site is linked to this repo and HQ gets a new Netlify site (name to be decided by David; use a clearly marked placeholder) | `/hq/...` |
| Scavenger Hunt Builder | `dschoenbauer/davesgeektools-scavenger-hunt` (local: `../davesgeektools-scavenger-hunt`) | `dgt-scavenger-hunt` → `https://dgt-scavenger-hunt.netlify.app` | `/scavenger-hunt/` |
| Minecraft | none yet | none | "coming soon" card |
| Family games | none yet | none | "coming soon" card |

**Brand:** Hank the Wizard is the mascot across the family. Reuse the existing art: the scavenger hunt repo has `public/brand/` (header marks, favicons, print badge) and `docs/brand.md`. Don't invent new colors or fonts without David. The scavenger hunt's look ("Confetti": Radix plum, mauve and amber, Fredoka and Figtree) is its own. **Nothing visual should come from the HeroQuest site.**

## How davesgeektools.com works today (verified from HQ's `production` branch)

HQ's `public/_redirects`, in order:

```
/scavenger-hunt/*   https://dgt-scavenger-hunt.netlify.app/scavenger-hunt/:splat   200!
/                   /hq/player-select/     301
/hq/                /hq/player-select/     301
/player/            /hq/player/            301
...then old-name 301s under /hq/ and /HQ/ (kebab-case renames, HQ #818)
```

- **HQ already lives under `/hq/`.** The root `/` is only a 301 to `/hq/player-select/`, so "HQ moves under /hq" is mostly done. What changes is who owns `/`.
- **HQ also serves files at the domain root**, outside `/hq/`: `ads.txt`, `robots.txt`, `sitemap.xml` (built), and `/assets`, `/css`, `/favicon`, `/forms`, `/img`, `/js`, `/locales`, `/whats-new`. `/js` is webpack output, so it's gitignored and easy to miss, but every HQ page needs it. **This is the biggest migration risk:** a missed folder is a broken HQ page. HQ moves all eight folders under `/hq/` before the cutover (see Decisions).
- **Saved characters store `/img/...` paths on players' devices**, so this repo must permanently redirect `/img/*` to `/hq/img/*` and never use `/img` for its own files.
- **HQ's web manifest starts at `/`**, so installed HQ apps would open the hub. HQ fixes the manifest before the cutover.
- **Redirect rules are case-sensitive.** Old `/HQ/...` links need their own proxy rule next to `/hq/*`.
- `robots.txt` (HQ) lists two sitemaps: `https://davesgeektools.com/sitemap.xml` and `https://davesgeektools.com/scavenger-hunt/sitemap.xml`.
- `ads.txt` (HQ) carries the AdSense publisher line. AdSense requires it at the domain root, so it has to keep answering at `https://davesgeektools.com/ads.txt` through the cutover with no gap (AdSense verification).

### Proxy lessons from the scavenger hunt (keep them)

- Use `200!` rewrites to the **`.netlify.app` host**, never a custom domain, with the target path keeping the prefix: `/scavenger-hunt/*  https://dgt-scavenger-hunt.netlify.app/scavenger-hunt/:splat  200!`.
- **Never add a separate rule for `/scavenger-hunt` without the slash.** Netlify normalizes trailing slashes, so a forced 301 to `/scavenger-hunt/` loops (proved on HQ #1264). The splat rule serves the bare path, and the app adds the slash in the browser.
- The proxy targets the product's **production** deploy (`dgt-scavenger-hunt.netlify.app`), never `main--…`, which is unreleased work.
- **Proxy rules go first in `_redirects`**, so nothing shadows them.
- Each product sets its own canonical URLs on `https://davesgeektools.com/...`. Don't send `X-Robots-Tag: noindex` from anything a proxy passes through, because it would de-index the real pages.
- Background and rollback steps: `../davesgeektools-scavenger-hunt/docs/hosting.md`.

## Hard rules

- **No ads on any `/hq` page, ever.** AdSense auto ads stay **off**, since that setting is site-wide. Ads exist only in the scavenger hunt, behind its own consent gating. `ads.txt` isn't ad code and is fine at the root.
- **No Netlify Functions or Edge Functions.** David said no in the scavenger hunt project. Reconsider only if he asks.
- **CSP with no inline `style=` and no inline scripts.** Use classes and external files.
- **Accessibility is mandatory (WCAG 2.2 AA):** semantic landmarks, a real heading order, visible focus styles, meaningful link text, and axe passing.
- **Market to parents as hosts,** not as child-directed (COPPA).
- **No em dashes in user-facing copy.**
- **Don't change the HQ or scavenger hunt repos** as part of this repo's issues. If HQ needs a change (for example, root files moving under `/hq/`), list it in the proposal so David can open an issue there.
- **Don't deploy or touch Netlify domain settings.** David does the cutover himself.

## Process (how David works)

- **The GitHub issues are the spec.** If something is unclear, ask in an issue comment; don't guess.
- **Propose first when an issue says so,** then wait for David's explicit OK. Don't build in parallel.
- **Branches and PRs:** one branch and one PR per issue, always against `main`. Never stack PRs on another feature branch. Merge `main` in; **never rebase**, and never force-push.
- **Never merge.** David reviews and merges every PR, including releases.
- **Wording:** every new or changed user-facing line goes to David for approval before it lands. When he's drafting copy, agree the exact text in chat first, then send it on. Use his wording verbatim.
- **Estimates in real wall-clock Claude time,** test runs included, never human-developer hours. For scale, a small UI change in the scavenger hunt took about 30 minutes, most of it test runs.
- **Talk to the person doing the work before proposing changes to it.** In design choices, reuse existing code, but follow the conventions users expect.
- **Bugs and merge conflicts come before new work.**
- **Status updates:** report what changed, and raise a blocker once. No repeated "still waiting on you" lists.
- **Screenshots:** for UI work, include them at 320px and on desktop, and judge them against David's intent, not just the ticket text.
- **Shared checkouts:** if more than one Claude session uses a working directory, never switch branches in someone else's checkout. Use `git worktree`.
- **Private details:** keep David's email and other personal details out of anything sent to outside services.

## Decisions (David, 2026-12-15)

1. **Cutover:** the domain stays on its existing Netlify site (`herosquestplayersheet`), which gets linked to this repo. HQ moves to a new Netlify site. The domain, DNS and certificate don't move, and rollback is "Publish deploy" on the last HQ deploy.
2. **HQ's root folders** move under `/hq/` in an HQ release before the cutover. David opens that issue in the HQ repo.

The full plan is the proposal comment on #1. It still needs David's OK before anything is built. The decisions above replace questions 1, 4 and 5 below.

## Open questions to raise in the #1 proposal

1. HQ's Netlify `.netlify.app` name (needed for the `/hq/*` proxy target).
2. Static HTML and CSS by hand, or a minimal build (for example Vite, the scavenger hunt's stack)? Keep it lightweight and justify any dependency.
3. Sitemap: a sitemap index pointing at each product's own sitemap (HQ's, and `/scavenger-hunt/sitemap.xml`), or one flat list? An index means each product keeps owning its own URLs.
4. Cutover order: add the domain to the new site, keep `ads.txt` and the root files serving, then move DNS and the domain. Include redirects for old HQ root URLs, Search Console (property and sitemaps), and a rollback (Netlify "Publish deploy" of the previous deploy, and moving the domain back).
5. Where the root-level HQ files go (see the risk above).

## Commands

None yet. Add the real commands here (install, dev, build, test, lint, axe) as soon as the stack is approved and scaffolded.
