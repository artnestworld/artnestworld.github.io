# Connect Your gallery

The static page is `/your-gallery/`. Without an endpoint it is a clearly labelled, in-memory preview: artwork disappears on reload and nothing is uploaded. No Google connection has been deployed by this change.

The gallery opens onto a responsive bento artwork wall, with the upload form in an accessible dialog. QR links ending in `#share-art` open that dialog automatically. The disconnected preview includes 12 original local SVG studies, labelled as a preview collection, rather than pretending to show visitor submissions. These samples are not shown when a real backend is configured. The sample generator is `scripts/generate-gallery-studies.cjs`.

Navigation, gallery title, and footer are tiles in the same bento canvas on this route. A compact “Add your art” button sits at the top right of the navigation tile. Clicking or tapping artwork opens the full artwork dialog with creator and any shared country; there is no enlarged hover preview. Country is optional and self-reported in the upload form, never inferred from GPS. For an already deployed nine-column spreadsheet, run `addCountryColumn()` once and redeploy the script; new setups include `country` in column J.

## Google setup (client-owned account)

1. Open https://script.google.com and create a standalone project. Paste `Code.gs` into its editor.
2. Run `setup()` once and authorize Sheets and Drive access. The execution log gives the moderation spreadsheet URL. The script properties record the private spreadsheet and folder IDs. Keep those files private.
3. Deploy → New deployment → Web app. Execute as **Me**, access **Anyone** (anonymous access). Some Workspace administrators disallow this; a supported account is required. Copy the deployed `/exec` URL, not the editor or test URL.
4. For local development, copy `.env.example` to `.env.local`, set `NEXT_PUBLIC_ART_WALL_ENDPOINT` to that URL, and restart Next.js.
5. For GitHub Pages, create a repository Actions **variable** named `ART_WALL_ENDPOINT` with that URL, then run the Pages deployment workflow. The workflow passes it into the static build. It contains no secret credentials. Later script edits need a new deployment version.

## Acceptance checks before public QR codes

- Test on the real HTTPS domain in mobile Safari and Chrome. Submit a JPG, PNG, and WebP; open the larger artwork; reload on another device and verify persistence.
- Confirm the cross-origin Apps Script POST returns readable JSON after Google's redirect. The client uses a simple `text/plain` POST to avoid preflight; account restrictions, redirects, and browser privacy settings still need testing against the real deployment. A failed or unreadable response must never be described as a successful upload.
- Try denied GPS permission and manual location. Phone coordinates are rounded to two decimals (roughly kilometre scale, not guaranteed anonymity); location is optional and public. No reverse geocoding or external map service is used.
- Test invalid images, oversized files, missing consent, a connection failure, and retrying the same submission. Backend IDs make retries idempotent. New image selection creates a new ID.
- Change a row's `status` from `visible` to `hidden`, then refresh the wall. Its detail endpoint must stop returning the image. Already downloaded images cannot be recalled. Never delete or reorder the header columns. To erase the underlying image files as well, trash the two files listed in that row and remove the row.

## QR destinations

Print QR codes targeting the permanent site URL, **not** the Apps Script endpoint:

- `https://artnestworld.com/your-gallery/`
- `https://artnestworld.com/your-gallery/?place=ArtNest%20Cafe#share-art`
- `https://artnestworld.com/your-gallery/?place=ArtNest%20Stay#share-art`

The `place` parameter prefills an editable public label. It is not proof of attendance. No camera access is needed by the website to open a QR link. Venue names should be confirmed before printing.

## Prototype limits and choices

- No login and no approval: successfully stored work is immediately visible. There is no content moderation or account identity verification.
- Original files are not uploaded. The browser creates a WebP (JPEG fallback) display copy up to 1600 px / 450 KB and a thumbnail up to 480 px / 55 KB, preserves proportions, never upscales, and flattens transparent areas to white. Canvas re-encoding avoids copying original EXIF/GPS metadata. PNG/JPG/WebP input only; HEIC and animated formats are not supported.
- The backend checks body size, required fields, consent, image signatures, and byte limits. It does not fully decode images or enforce pixel dimensions independently. Client checks can be bypassed.
- Honeypot plus a **global 40-submissions-per-UTC-day cap**, under a script lock, are basic storage controls, not comprehensive spam prevention. There is no reliable per-person limit without identity; attackers can consume the daily cap or Google quotas. Add stronger abuse controls before a high-traffic launch.
- Private Drive images are returned as data URLs by Apps Script. Ordinary Drive sharing links and undocumented thumbnail URLs are not used. Public responses expose only visible artwork data and no Drive IDs or private sheet data. Responses contain up to 24 latest visible thumbnails; larger images load on demand. There is no pagination or older-artwork browsing yet.
- Base64 increases transfer size by about one third. This deliberately small prototype is subject to Apps Script/Drive quotas and is not an unlimited image CDN. Only manual refresh/navigation reloads the gallery; a submitter sees their successful upload immediately. Plan proper caching and image delivery before growing the gallery.
- Setup/deployment requires the client's Google authorization and repository variable. Verify end-to-end before advertising instant publication.
