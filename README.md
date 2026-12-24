# وِرد التسميع | Mutashabihat Hafs

An Arabic Quran memorization app for the Hafs narration. Choose a surah, juz, hizb or quarter, recite from memory, then reveal the verse. Compare similar passages, save a pair for review, listen to a reciter on repeat or look up a word in *Al-Siraj fi Bayan Gharib al-Quran*.

[Open the app on GitHub Pages](https://emanalshazly.github.io/mutashabihat-hafs/) · [Open on Netlify](https://mutashabihat-hafs.netlify.app/)

## Run locally

To get an editable copy on another computer:

```sh
git clone https://github.com/emanalshazly/mutashabihat-hafs.git
cd mutashabihat-hafs
```

Install Node.js 22 or later. On Windows, double-click **افتح التطبيق.cmd** in the project folder. On any platform, run this command from the same folder:

```sh
node tools/serve.cjs 4187 127.0.0.1
```

Open <http://127.0.0.1:4187/>. The local copy includes the Quran text, lessons and glossary. Streaming recitations and following external references require internet access.

Saved pairs, review dates and daily goals are stored in the current browser. Localhost, GitHub Pages and Netlify each have their own history. Keep using the same address and browser to return to your saved reviews.

## Edit and test

- `data/` contains the Quran text, divisions, glossary and verse comparisons.
- `engine.js`, `app.js`, `audio.js`, `search.js`, `review.js` and `practice.js` implement practice, playback and review. The interface is in `index.html` and `styles.css`.
- Review dates come from `fsrs.js`, a minified copy of [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 6.0.1.
- The in-app **المصادر** page links to the references. See [third-party notices](THIRD-PARTY-NOTICES.md) for the text, fonts and other materials.

```sh
npm test
npm install && npx playwright install chromium   # once, for the browser tests
npm run test:browser
pwsh -File scripts/build-quran.ps1 -Check
pwsh -File scripts/build-public.ps1 -OutputDirectory _site
```

The build expects an empty output directory. Pushing to `main` runs the Quran source check and unit tests, then publishes the static files to GitHub Pages. Pull requests run the same checks without publishing. The release build stamps `sw.js` so each release has its own offline cache.

## License

The program code is released under the [MIT License](LICENSE); [NOTICE](NOTICE) says what it covers. The Quran text, lessons, glossary, fonts and recitations are not covered by it; see [third-party notices](THIRD-PARTY-NOTICES.md).
