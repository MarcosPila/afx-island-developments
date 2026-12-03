# AFX Island Developments: website

Home renovations and repairs across the GTA. Built by Pila Web Co.

Static site: plain HTML pages, one stylesheet and two small scripts. No build step, no framework, no backend. Motion is limited to small hover effects. No third-party requests: the fonts are self-hosted.

Live preview: https://marcospila.github.io/afx-island-developments/

## Pages

| File | What it is |
|---|---|
| `index.html` | Home: headline, call and estimate buttons, the animated logo reveal, the 8 services, and a Recent work section with a 4 x 4 grid of real project photos |
| `services.html` | The 8 service categories with examples, each linking to the estimate form |
| `work.html` | Photo gallery of 18 real projects (bathrooms, kitchens, decks, fences, exterior), four across, with category filters and a full-size photo viewer |
| `about.html` | About Alberto and AFX, plus the 5-step "How it works" |
| `faq.html` | Questions and answers |
| `quote.html` | Single-screen estimate form. It builds a message; the visitor's own text or email app sends it |
| `permits.html` | Permit guide: what usually needs a building permit in Ontario, what usually doesn't, and what depends (general information; linked from the footer and the FAQ) |
| `privacy.html` | "Privacy and data collection": the customer-facing privacy policy (what is collected, why, consent, sharing, retention, safeguards, access requests, complaints) |
| `docs/AFX-Privacy-and-Data-Collection.pdf` | Downloadable copy of the privacy page, linked from it. Rebuild it after any change to `privacy.html`: `python tools/make-privacy-pdf.py` (needs `pip install reportlab`; uses Arial from the Windows fonts folder) |
| `js/config.js` | Website settings. `api` is the address of the Google booking and email script; empty means the form only opens the visitor's own text or email app |
| `integrations/google-apps-script/` | `Code.gs` and a setup guide: the estimate form's "Send request" button emails Alberto and lets visitors book a free visit from his Google Calendar |
| `docs/AFX-Staff-Privacy-Policy.pdf` | Downloadable staff privacy policy and acknowledgement form, linked from the Privacy page |
| `landing.html` | Landing page for paid ads (not linked from the site, never indexed): headline, call button, trades and the estimate form |
| `llms.txt` | A plain-text summary of the business for AI assistants (real facts only) |

The header, footer and `<head>` tags are repeated in every page, so a change to the menu means editing all the HTML files.

## Updating the live site

Pages deploys the `main` branch automatically. Edit files, then:

```powershell
git add -A
git commit -m "Describe the change"
git push
```

The live site refreshes in about a minute.

## Editing content

- **Services and examples:** `services.html` (full cards) and `index.html` (short tiles).
- **Projects and photos:** `work.html`. Each photo is one `<figure class="shot" data-cat="bathrooms|kitchens|decks|fences|exterior">` with a square 600 px thumbnail (`img/work/NAME-sq.jpg`, used in the grid) and a full-size version (`img/work/NAME.jpg`, opened in the viewer). The Home page shows 16 of them in a 4 x 4 grid under "Recent work" (2 across and 8 tiles on phones); each tile links to `work.html#NAME`, which opens that photo in the viewer. To add a photo: save both versions without metadata (no GPS), blur any house number or street sign, and copy an existing `<figure>` (and, for Home, an `<a class="ph">`).
- **FAQ:** `faq.html`. If you change an answer, also update the matching text in the `FAQPage` JSON-LD in that file's `<head>`.
- **Instagram and Facebook links:** open `js/site.js` and paste the full profile addresses into `SOCIAL` at the top (for example `instagram: 'https://www.instagram.com/yourhandle'`). Every icon on every page, including the mobile menu, starts working. Until then the icons do nothing when clicked.
- **Phone and email:** search for `416 435 9967` and `afxdevelopments@gmail.com`, and for `PHONE` / `EMAIL` in `js/quote.js`.
- **Estimate form wording, trades and the budget / "how did you hear" choices:** `quote.html` and `landing.html` (the same form is in both); message format in `js/quote.js`.
- **Permit guide lists:** `permits.html`. Have Alberto review them; rules vary by city.

## Design

Soft, seamless panels in an Apple-like style. No outlines, no hard shadows, no drafting grid, large rounded corners. Greens come from the logo (`css/site.css`, `:root`): forest `#1c3019` and olive `#5b623d`. The accent is the logo's sage green: `--copper: #869a72` (the token keeps its old name from when the accent was gold), with `--copper-dark` for hover, `--copper-light: #b7c6a3` for sage on dark areas and `--accent-text: #4d6140` for small sage text and links on light areas (`#b7c6a3` in dark mode; every pairing was checked against WCAG AA). Buttons are neutral: forest green with cream text on light surfaces, cream with forest text on dark surfaces and in dark mode (`--sel-bg` / `--sel-fg`). Sage stays on tags, the "permit" pill and link text; text on sage is forest green (`--on-accent`). There is no gold or orange anywhere: every colour comes from the logo. Headings are condensed Archivo in upper case, body is Source Sans 3, the wordmark uses Cinzel.

**Surfaces:** the page is `--paper` and panels are a soft tint of it (`--card`, about 4% darker in light mode; about 7% lighter in dark mode), so they sit seamlessly on the page. Inputs, chips and secondary buttons use `--field`. Radii: `--r-card` 24px, `--r-tile` 22px, `--r-field` 14px; buttons and chips are pills; icon buttons are circles. The dark header/hero (and the dark page headers on inner pages) fade smoothly into the page colour, and the page fades into the footer (`--fade` in `.hero, .page-head`, and `.footer-fade`).

**Cards:** home tiles, service cards, project cards, steps, stats and the estimate panels share one rule (the block starting `/* cards: soft tinted panels ... */`). The FAQ is a single panel with thin dividers (`--divider`). The only remaining outline-like marks are the thin FAQ dividers and the red error ring on invalid form fields (kept for accessibility).

**Hover:** cards rise 3px with a soft shadow (and the Home tiles warm slightly), buttons rise 2px, chips and icon buttons rise 1px, and link underlines ease out. Short transitions (about 0.2s), only on devices with a real pointer, and off when the visitor has "reduce motion" turned on (see the `@media (hover: hover)` and `prefers-reduced-motion` blocks at the end of `css/site.css`).

**Logo reveal (Home hero):** a 10-second logo animation (`video/afx-logo-reveal.mp4`, 1920 x 1080, about 1 MB, no sound) plays once, muted, when the Home page loads and then stays on the finished logo. The lettering flies in as pieces, then the landscape, trees and text build in. It was generated with Higgsfield Kling 4.0 and then recoloured frame by frame (charcoal letters, sage landscape, forest-green trees) so the motion is identical to the first approved version and the last frame matches the logo image. It is the backdrop of the Home hero, above the "Home renovations & repairs across the GTA" headline block, which sits below it and is centred. The video's own background is the band's beige (`--band-bg: #ece3cc`, which is the colour browsers show for the video's flat beige background) and its outer edge is feathered with a mask, so the animation blends into the page with no box (same in dark mode). There is no still logo image: when the visitor has "reduce motion" or data saver on, or the video is blocked, errors, or is not playing within 7 seconds (for example iPhone low-power mode), the animation area is removed and the hero closes up around the headline (the video is not downloaded for reduce-motion and data-saver visitors). The playback logic is the "Logo reveal" block at the top of `js/site.js`; the styles are `.hero.has-stage` and `.hero-stage` in `css/site.css`. The logo's size sets how far the headline moves down (`--logo-w`, `--zone`). The ads landing page (`landing.html`) deliberately keeps a static logo so it loads fast. To swap the animation, replace `video/afx-logo-reveal.mp4` and keep the video's first frame an empty background colour and its last frame the finished logo. The animation, the header logo (`img/afx-mark-color.png`) and the footer and landing logo (`img/afx-logo-color.png`) all use the original logo colours: charcoal letters, forest-green trees and a sage-green landscape. They were cut out of the logo image with transparent backgrounds, so they only look right on the beige band colour.

**Phone call bar:** on phones (700px and narrower) a frosted-glass bar (translucent plus blur, soft shadow) stays at the bottom with Call and Free estimate (Call only on the estimate page). It is `.mobile-bar` in `css/site.css`.

**Light and dark:** the site follows the visitor's system setting until they use the switch in the header; the choice is saved in `localStorage` as `afx-theme`. The header, hero / page heads and footer use the logo's beige in both themes (tokens `--band-bg`, `--band-fg`, `--band-soft`, `--band-accent` in `css/site.css`), so the logos show in their original colours and the text on these bands is always dark green. In dark mode the page below them is dark, and the bands fade into it. Contrast was checked against WCAG AA in both themes.

## Preview mode (on now)

While the client reviews the site, it is marked as a preview:

- Every page carries `<meta name="robots" content="noindex, nofollow">`, so Google won't list it.
- Every page shows a "Preview" bar at the top (`PREVIEW-BAR:START` to `PREVIEW-BAR:END` in the HTML).
- `robots.txt` still allows crawling, which is needed for the noindex tag to be seen. `sitemap.xml` is ready but not advertised yet.

## Launch checklist

1. In every HTML file except `landing.html`: delete the `noindex` meta line and the `PREVIEW-BAR` block. Keep the `noindex` line in `landing.html` for good (it is only for paid ads).
2. In `robots.txt`: uncomment the `Sitemap:` line.
3. If the site gets its own domain, replace `https://marcospila.github.io/afx-island-developments/` everywhere (canonical and `og:` tags in every page, JSON-LD in `index.html`, `robots.txt`, `sitemap.xml`, and the links in `llms.txt`). Also update the "Website hosting" paragraph in `privacy.html` if the host changes.
4. Get Alberto's sign-off on the services examples, process steps, FAQ, About and privacy wording.
5. Replace the project photos with the original, full-size files from Alberto's phone. The current ones are about 1290 px wide, the largest copies available when they were added.
6. Test the "Send by text" and "Send by email" buttons on an iPhone and an Android phone.
7. Have Alberto check the permit guide (`permits.html`) and its FAQ answer.

## Booking and email (needs a 10-minute setup before launch)

The estimate form can send requests to afxdevelopments@gmail.com and book free visits into Alberto's Google Calendar. It is built and tested, but off until `api` in `js/config.js` is set. Follow `integrations/google-apps-script/README.md` signed in as the AFX Google account. Confirm the visit hours with Alberto first (the ones in `Code.gs` are placeholders). The Privacy page already describes this feature, so either switch it on or remove those sentences.

## Content still needed (nothing here may be invented)

- **Google reviews:** the Google Business Profile link, star rating and review count, to show as a linked review badge. (The old 4.8 Facebook Marketplace rating was removed because it belongs to a personal account.)
- **Before and after photos:** real pairs, each with the area, the scope of work and the time it took.
- **Privacy policy sign-off:** Alberto should read the Privacy page and the internal staff policy (`AFX-Customer-Privacy-Policy_internal.docx` / `.pdf`, kept outside this repository in `E:\Afx\afx-business-docs`) and confirm they match how AFX really works: that he is the privacy contact, the six-year record keeping, who else helps on jobs, and that anyone working with AFX signs the acknowledgement. Both policies are published as PDFs on the Privacy page (`docs/AFX-Staff-Privacy-Policy.pdf` is a copy of the staff policy; its editable Word file lives outside this repository).
- **Credentials:** licence number (if any), liability insurance details, WSIB status and the wording of a written warranty.
- **Photo upload on the estimate form:** needs a small form service or backend, because the form currently only opens the visitor's own text or email app. Decide where requests should land (for example a form service or a Cloudflare Worker).
- **Cost guide:** Alberto's real starting prices per service.
- **City pages (Toronto, Mississauga, Brampton and so on):** real local details, such as neighbourhoods served and real jobs there.
- **Meet Alberto:** his photo and a few lines in his own words.
- **Longer FAQ and the free guide:** Alberto's real answers (timelines, payment, warranty, clean-up) and what the guide should contain; an email-collection form also needs a service behind it.
- **15-minute call booking:** an account with a booking tool (for example Cal.com or Calendly) and its link.

## Other files

| Path | What it is |
|---|---|
| `css/site.css` | All styles |
| `js/site.js`, `js/quote.js` | Theme switch, social links, mobile menu, copy buttons and work filter / estimate form |
| `fonts/` | Self-hosted Archivo, Cinzel and Source Sans 3 (latin subsets, SIL OFL licence) |
| `img/` | Logo files, favicons, and the 1200×630 share image `og-image.png`; `img/work/` holds the project photos |
| `video/` | The logo reveal animation |

## Rules

Only real information goes on the site: no invented prices, reviews, team members, years in business or warranties.
