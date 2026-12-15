![Chroma Deck](docs/cover.svg)

# Chroma Deck

[Open the palette studio](https://ahhcilshh.github.io/chroma-deck/) · [Report an issue](https://github.com/AhhcilShh/chroma-deck/issues)

Build a five-color palette, check the contrast of two swatches, then drop the exact same colors into CSS or JSON. Everything runs in the browser.

## Make your first palette

1. Pick **Studio mix**, **Analogous**, **Complementary**, **Triadic** or **Monochrome** and select **Generate**. The first locked non-gray color anchors the harmony.
2. Lock favorites to keep them through generation. Use the pencil to edit any swatch with a native picker or a three- or six-digit hex code. Select a hex code to copy it.
3. In **Contrast lab**, choose text and background colors. Switch them to preview both directions. If normal text falls short of AA, review the proposed color and the swatch it would replace before applying.
4. Select **Export palette** to copy or download CSS variables or JSON tokens. Token names follow the swatch positions from left to right.

A CSS export defines variables on the document root. After loading the file, reference them from a stylesheet.

```css
.callout {
  color: var(--color-1);
  background: var(--color-5);
}
```

**Keyboard controls** — Press Space on the page to generate. Use Tab to reach controls and Enter or Space to activate them. Ctrl/Cmd + Z undoes the last palette change. Add Shift to redo. Escape closes an open dialog.

## Run locally

Use Node.js 20 or newer. The app and its unit tests have no external dependencies.

```sh
git clone https://github.com/AhhcilShh/chroma-deck.git
cd chroma-deck
npm start
```

Visit http://127.0.0.1:4173/ and run `npm test` from another terminal. To run the optional browser suite while the server is running, install Playwright and Chromium.

```sh
npm install --no-save --package-lock=false playwright@1.58.0
npx playwright install chromium
npm run test:browser
```

The browser suite uses a clean context. Set `TEST_URL` to check a different deployment.

## Privacy and limits

The app stores the last five hex values in local storage when available. It sends no palette data to a server and includes no analytics or external scripts. A reload clears locks, mode selection and up to 60 steps of undo history. Exports, manual edits, undo and contrast corrections work independently of generation locks.

Contrast checks use opaque sRGB and the WCAG 2 relative luminance formula. Decisions use the unrounded ratio. The suggested replacement progressively blends text toward white or black until it reaches 4.5:1. A passing pair alone cannot tell you whether an entire interface is accessible. Transparency, gradients, photos and font rendering require separate checks. Swatch names are approximate, and harmony presets cannot guarantee that every pair passes.

## Panduan singkat

Buka [Chroma Deck](https://ahhcilshh.github.io/chroma-deck/), pilih jenis harmoni, lalu klik **Generate**. Klik gembok untuk mempertahankan warna saat membuat kombinasi baru. Gunakan ikon pensil untuk mengubah warna dan klik kode hex untuk menyalinnya. Periksa warna teks serta latar di **Contrast lab**, lalu unduh hasil melalui **Export palette**.

## Author and license

Created by [AhhcilShh](https://github.com/AhhcilShh). Released under the [MIT License](LICENSE).

## More from [AhhcilShh](https://github.com/AhhcilShh)

[Snippet Studio](https://github.com/AhhcilShh/snippet-studio) · [Overlap Clock](https://github.com/AhhcilShh/overlap-clock) · [Athena Workbench](https://github.com/AhhcilShh/athena-workbench)
