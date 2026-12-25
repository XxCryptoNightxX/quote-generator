# Quote Generator

## Back up your collection

Use **Export backup** to download saved quotes and favorites as JSON. To restore or move them to another browser, choose **Import backup**, select that file, then confirm **Merge** (keeps existing quotes and favorites) or **Replace** (replaces the whole collection, including favorites). Importing a file alone never changes the collection. Empty backups can clear a collection only after an explicit replacement confirmation.

Imports accept this application's version 1 format, up to 2 MB and 10,000 quotes, and reject malformed or invalid records before applying changes. Quote text remains plain text, including text that resembles HTML. Exported files contain your quote text; store them somewhere appropriate. This is a local backup, not account synchronization.

## Optional 3D quote accent

The source application includes an animated React Three Fiber quotation-mark sculpture in the featured card. The gold marks float and turn gently over a seven-second cycle on desktop and mobile, without needing a pointer. Move the pointer over the marks for an additional gentle tilt, or use **3D animation** to switch it off. The preference is saved in this browser when storage is available. Only the sculpture moves; the quote text and controls stay still.

The quote text and actions remain ordinary HTML. A static quotation mark is shown while the 3D code loads, when the effect is off, when reduced motion is requested, or when WebGL is unavailable. Three.js and Fiber load in a separate optional chunk. Animation adds continuous GPU work while the sculpture is visible; rendering pauses when it leaves the viewport or the browser tab is hidden. Reduced-motion preferences and the off toggle remove the 3D scene entirely. Pixel density is capped at 1.5 to limit rendering cost.

This change applies to this repository's source application. The separately built portfolio demo below pins its own source revision and is not automatically updated by a source change here.

<!-- modernized-demo:start -->
## Try the modernized live demo

[**Open Quote Generator →**](https://xxcryptonightxx.github.io/XxCryptoNightxX/quote-generator/) · [All eight demos](https://xxcryptonightxx.github.io/XxCryptoNightxX/) · [Demo source branch](https://github.com/XxCryptoNightxX/quote-generator/tree/finish/quote-generator)

A reading-focused quote collection with a refreshed featured quote, collection cards, and search.

- Search quote text and filter the collection to your saved favorites.
- Copy the current quote and keep history and favorites across visits.
- Start with sample quotes; the built-in collection also works when the optional live quote service is unavailable.

**Try it:** Search for “decision”, save the matching quote, and find it again under Favorites.

No account is needed for the hosted demo. Demo activity is saved in your browser.

The live edition includes the portfolio’s responsive styling and project switcher, plus collection search. These additions are applied by the [portfolio build](https://github.com/XxCryptoNightxX/XxCryptoNightxX/tree/main/demos); a source-only local checkout may look different. The existing setup guide below covers the source application.
<!-- modernized-screenshots:start -->
### Modernized demo screenshots

Captured from the live portfolio demo in December 2026 using sample/demo data. Click an image to open the app.

<a href="https://xxcryptonightxx.github.io/XxCryptoNightxX/quote-generator/"><img src="docs/modernized-demo-desktop.jpg" width="960" alt="Quote Generator desktop featured quote and collection controls"></a>

<details>
<summary>See the mobile layout</summary>

<a href="https://xxcryptonightxx.github.io/XxCryptoNightxX/quote-generator/"><img src="docs/modernized-demo-mobile.jpg" width="320" alt="Quote Generator mobile reading view with favorites and collection search"></a>

</details>
<!-- modernized-screenshots:end -->

<!-- modernized-demo:end -->

![JavaScript](https://img.shields.io/badge/JavaScript-725900?style=flat-square&logo=javascript&logoColor=white) ![React](https://img.shields.io/badge/React-087EA4?style=flat-square&logo=react&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-6248B5?style=flat-square&logo=vite&logoColor=white) ![CSS](https://img.shields.io/badge/CSS-2653A2?style=flat-square&logo=css&logoColor=white) ![Node.js test runner](https://img.shields.io/badge/Node.js%20test%20runner-316A32?style=flat-square&logo=nodedotjs&logoColor=white)

Discover a quote, copy it, or save it to your favorites. When the live service is unavailable, the app uses a built-in collection.

![Quote Generator showing a featured quote and a saved favorite](docs/quote-generator-preview.png)

[Quick start](#quick-start) · [Build it step by step](#build-it-step-by-step) · [Test your work](#test-your-work)

## Case study

[![Open the live Quote Generator demo. Save a sample quote and find it in Favorites.](docs/quote-generator-walkthrough.gif)](https://xxcryptonightxx.github.io/XxCryptoNightxX/quote-generator/)

I built a React quote collection that falls back to an original offline collection when the live API is unavailable. History and favorites are saved in the browser, and clearing the history keeps saved favorites. The live demo starts with quotes so visitors can try the collection tools right away.

## Quick start

Use Node.js 26 and npm 10 or later. [Package engines](package.json) also list the supported Node.js 22 and 24 versions.

```sh
git clone https://github.com/XxCryptoNightxX/quote-generator.git
cd quote-generator
npm ci
npm start
```

Open [Quote Generator on port 3000](http://127.0.0.1:3000/).

## Build it step by step

### 1. Render the first screen

Mount React from [`src/main.jsx`](src/main.jsx) and use [`App.jsx`](src/App.jsx) to render a featured quote, an **Add quote** button, a status message, and a collection. Start with an empty state for a new visitor.

**Checkpoint.** Open the app in a fresh browser context and verify both the featured area and the collection explain what to do next.

### 2. Fetch a quote and handle an unavailable API

Put the live request in [`quotes.js`](src/quotes.js). Check the HTTP response and validate that the API returned nonempty quote text. Disable **Add quote** while the request runs. In the app, use an abort timeout of 4.5 seconds and fall back to a quote from the local collection when the live request fails.

**Checkpoint.** Press **Add quote** and check the source label. Block the API request in the network panel, try again, and look for **Local collection**.

### 3. Make the collection useful

Keep the newest quote at the top and reuse its record when the same text and source appear again. Save a quote as a favorite, then filter the collection with **Favorites**. Use **Copy current quote** to copy the featured text.

**Checkpoint.** Save one quote, add another, and switch between **All quotes** and **Favorites**. Paste the copied quote into a scratch note.

### 4. Save history across visits

Read and validate the history from browser storage. Normalize records from the earlier app and keep the same storage key so its existing quotes are preserved. Listen for storage changes from other tabs on the same origin, and report a storage error if the browser can’t save.

**Checkpoint.** Reload the page and open a second tab on the same port. Check that your saved favorite appears in both tabs.

### 5. Clear history with confirmation

Make **Clear history** open a confirmation with a way to keep the history. Once confirmed, remove ordinary entries and keep favorites. If a quote request is in progress, cancel it so a late response can’t restore a cleared entry.

**Checkpoint.** Save one quote, add an unsaved one, and confirm **Clear history**. Verify the favorite stays and the unsaved quote disappears.

```mermaid
flowchart LR
    Add["Add a quote"] --> API["Fetch and validate"]
    API -->|Success| Result["Add to collection"]
    API -->|Unavailable| Local["Use a local quote"]
    Local --> Result
    Result --> Store["Save history and favorites in the browser"]
```

## Test your work

```sh
npm test
npm run build
```

[The tests](src/quotes.test.js) cover stored history normalization, local quotes, and API response handling. The production build goes into `dist/` and runs on a static host. `npm run preview` serves it locally on port 3000.
