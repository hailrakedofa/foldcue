# Foldcue

**An offline 8-page mini-zine maker. One sheet, one cut, no staples.**

Write and illustrate eight pages in reading order; Foldcue turns them into the right one-sided print layout, including the four upside-down pages. Flip through the zine, switch to the numbered fold proof, then print to A4 or US Letter. No account, upload, installation, or network required.

![Night Walk’s eight illustrated pages arranged on a single landscape sheet. The upper four pages are upside down, with the center slit marked in red.](demo/night-walk-a4.svg)

## Try it in 30 seconds

1. Open [Foldcue.html](dist/Foldcue.html) on GitHub, choose **Download raw file**, then open the downloaded file in a modern browser.
2. The included **Night Walk** zine is ready to explore. Switch between **Print sheet** and **Read zine**, or choose **Show fold proof** for the numbers, orientation arrows, and center slit.
3. Start a blank zine, or edit the example. Pick a page, add a title and body, choose a paper color and built-in drawing or add a local PNG, JPEG, or WebP. Use the arrows beside the page heading to move the page content one slot.
4. Choose A4 or US Letter landscape and **Print / Save PDF**. In the print dialog, select the matching paper, one-sided printing, 100% / Actual size, zero margins if offered, and no headers/footers. Print one scrap copy first. An **SVG** export is also available.
5. Use **Save project** to preserve an editable **.foldcue** file with any artwork embedded. Reopen it with **Open project**. Closing without saving does not otherwise preserve work.

## The paper model

The app reserves an adjustable text/art inset on all pages and prevents export when content does not fit. Use a smaller type setting, remove the artwork, or trim the copy. The inset keeps artwork away from folds and most printer clipping, but cannot turn an ordinary printer into a borderless one. Print and fold a test on your actual printer before a run.

| Sheet (landscape) | Paper size | Finished folded page |
|---|---:|---:|
| A4 | 297 × 210 mm | 74.25 × 105 mm |
| US Letter | 279.4 × 215.9 mm | 69.85 × 107.95 mm |

Top (rotated 180°): **5 · 4 · 3 · 2**. Bottom (upright): **6 · 7 · 8 · 1**. The only slit joins quarter and three-quarter positions along the center fold. Follow the five illustrated instructions below the workspace. This is the classic one-sheet mini zine, not multi-sheet booklet imposition.

## Local files and print portability

- Project files and artwork never leave your browser. No service worker, network calls, analytics, or cloud storage.
- Import accepts one raster artwork per page, up to 12 MiB per original and 50 megapixels. Artwork is resized to at most 1,400 px per side and stored with the project as WebP, retaining transparency when present.
- Exported SVG embeds the art but uses your system fonts; appearance can change on a computer with different fonts. Use your browser’s PDF for a portable print proof. Some vector editors do not render embedded WebP images.
- PDF is your browser’s **Save as PDF** output, not an uploaded conversion. Printer color and available margin vary. This version is a single sheet with eight fixed panels, not a freeform publishing suite.

## Build and verify

No runtime dependencies. Node 22+ for development. The builder assembles editable HTML/CSS/JS into [the single-file release](dist/Foldcue.html).

    npm ci
    npm run build
    npm test
    npx playwright install chromium
    npm run test:browser

The browser tests run from a local HTML file with networking disabled. Set FOLDCUE_BROWSER or FOLDCUE_AXE to use local test dependencies. To independently inspect the test-generated PDFs, install Poppler and Pillow, then run python test/print.py. See [verification notes](docs/verification.md) for what was and was not tested.

Search: **one sheet zine template**, **8 page mini zine maker**, **print booklet layout**.
