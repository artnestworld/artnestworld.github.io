# ArtNestWorld

Next.js App Router, TypeScript, and plain CSS. Shared components live in `components/`; experience data and journal content are easy to extend.

## Develop

Run `npm install`, then `npm run dev`. Open http://localhost:3000.

Run `npm run typecheck` and `npm run build` to validate. The build exports a static website to `out/`, suitable for GitHub Pages. Deploy the contents of `out/` (including `_next`) and include `.nojekyll`.

## Design and content

Paper, ink and watercolour, taken from Sandeepa Vithanage's own work: warm off-white background, Tenor Sans (headings) + Fraunces (reading text and italic accents) + Inter Tight (UI), dry-brush highlights (`public/images/brush-*.svg`; wrap words in `*stars*` in a page title to paint one), and his Red Mosque oxide red (`--red`) as the single accent. All styles live in `app/globals.css`.

- **Copy, links and artwork** are in `lib/site.ts`, including the Instagram accounts (`social`, `galleries`) and the café reels shown on the Café page (`cafeReels`: paste the code from a reel's link, `instagram.com/reel/<code>/`). Reels use Instagram's official embed frame, which loads only when scrolled into view. The three homepage gates (Stay, Café, Walks) and their pages come from the `streams` list there.
- **Homepage** is only the logo and three white classical arches (fluted Ionic columns and a moulded arch, modelled in code in `components/classicalArch.ts`), each standing on its own small floating rock with a few pebbles drifting beneath it and no floor (`components/floatingRock.ts`), with double doors; hovering one slowly narrows the lens a touch toward it and the doors come ajar; clicking one flies the camera through its doorway, then the page fades in (`components/Arches3D.tsx`, `components/ArrivalFade.tsx`, built with three.js), with no header or footer. three.js loads only on the homepage; if a browser has no WebGL, the page falls back to flat arches.
- **Artwork** by Sandeepa Vithanage (from his Art'o'San Studio site) is self-hosted in `public/art/`, at 1000px and 1800px wide. To add one, save both sizes as `<name>-1000.jpg` / `<name>-1800.jpg` and add it to `art` in `lib/site.ts`.
- `public/images/deckle.svg` is the torn-paper mask used on artwork edges.
- Stay amenities, prices, café menu and hours, and walk dates are deliberately not stated. Confirm them with the client before adding.

## The Wall (`/your-gallery/`)

Guests tap **Snap & pin your art**, which opens the phone camera directly. After the photo they see a bottom sheet with optional name and title fields and one **Pin it to the wall** button. Photos are resized and re-encoded in the browser (any format the browser can open, including iPhone HEIC in Safari), so original EXIF/GPS data is never uploaded. QR links ending in `#share-art` open the sheet straight away, and `?place=ArtNest%20Cafe` tags the drawing with a place.

Without a backend the wall runs in a clearly labelled preview mode (on-device only). Connecting it to Google Sheets and Drive is described in [google-apps-script/README.md](google-apps-script/README.md).

## GitHub Pages deployment

The workflow in `.github/workflows/deploy-pages.yml` runs on pushes to `main`, or manually from the Actions tab. It installs locked dependencies using `npm ci`, checks TypeScript, builds the static `out/` directory, verifies the main pages, and deploys using GitHub's Pages artifact actions.

1. Push the source code and `package-lock.json` to `artnestworld/artnestworld.github.io`.
2. In repository **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source.
3. Keep **artnestworld.com** configured as the custom domain in Settings → Pages, with the domain's DNS pointed at GitHub Pages. Enable **Enforce HTTPS** once GitHub makes it available.
4. Open the **Actions** tab to follow **Deploy to GitHub Pages**. Future pushes to `main` rebuild and deploy automatically.

Both `artnestworld.github.io` and the custom domain host this repository at `/`, so no repository-name `basePath` is needed. The workflow copies the root `CNAME` into the exported website; update that file and the Pages custom-domain setting when changing the domain. The workflow deploys `out/`; the old root `index.html` is not used.

No personal access token, server, or separately committed build output is required. GitHub supplies the deployment token. The first successful workflow run confirms the live deployment.

