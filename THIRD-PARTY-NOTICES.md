# Third-party notices

## Quran text and divisions

The Hafs text follows the Tanzil Project's Uthmani edition, version 1.1. The source carries copyright © 2007–2026 Tanzil Project and identifies Creative Commons Attribution 3.0. Tanzil permits verbatim distribution, requires its copyright notice to accompany substantial copies and derived files, and requires a visible source link. The full notice is preserved in [the source XML](data/quran-uthmani.xml) and [the application text](data/quran.js). The app footer links to Tanzil. [Tanzil Project](https://tanzil.net/) · [Text license](https://tanzil.net/docs/Text_License) · [Updates](https://tanzil.net/updates/)

Surah names and division boundaries use Quran Metadata v1.0, © 2008–2009 Tanzil.info. Its XML identifies the license as CC BY. The application associates each verbatim verse with its surah, verse number and quarter. [Metadata XML](data/quran-data.xml) · [Tanzil Quran Metadata](https://tanzil.net/docs/Quran_Metadata)

## Arabic word meanings

The Arabic glosses from **السراج في بيان غريب القرآن** by **محمد بن عبد العزيز الخضيري** use the **Arabic Language – Meanings of Words** edition published by **QuranEnc.com**, edition **1.0.0**, dated **2017-02-15**, key `arabic_seraj`. The [verse index](data/gharib.js) keeps the edition information and the publisher's gloss text. The publisher permits republication under its terms. Keep the content intact, name the publisher and source, state and retain the edition, report observations to the publisher, incorporate publisher updates and respect its advertising condition. [Edition and terms](https://quranenc.com/en/browse/arabic_seraj) · [Publisher's edition list](https://quranenc.com/ar/home) · [Publisher's API](https://quranenc.com/en/home/api)

The app also links each verse to **الموسوعة القرآنية** (Quranpedia.net), operated by **مركز أصول** (Osoul Center). Its parallel edition is book 2013, *معاني الكلمات من كتاب السراج في بيان غريب القرآن*, dump version **2026-08-10**, manifest **2026-12-01**. Quranpedia credits the respective authors and publishers of modern works. [Quranpedia](https://quranpedia.net/) · [Book 2013](https://quranpedia.net/book/2013) · [Data license](https://quranpedia.net/dumps/LICENSE.md)

## Similar passages and commentary

Quranpedia.net's similar-passages index supplied candidate verse groups for [the lesson data](data/remaining-surahs.js). The `similar.json.gz` dump identifies its version as **2026-12-05**. Lesson notes describe the wording of the selected verses. The citations attached to each lesson identify its sources, including **المختصر في تفسير القرآن الكريم** by **مركز تفسير للدراسات القرآنية** and works available through **المكتبة الشاملة**. [Quranpedia downloads](https://quranpedia.net/dumps) · [Data license](https://quranpedia.net/dumps/LICENSE.md) · [Changes since this dump](https://quranpedia.net/api/v1/changes?since=2026-12-05) · [مركز تفسير](https://tafsir.net/) · [المكتبة الشاملة](https://shamela.ws/)

## Fonts

| Bundled font | Copyright holder | License supplied with the font |
| --- | --- | --- |
| Amiri 1.001 and Amiri Quran 1.001 | Copyright 2010–2022 [The Amiri Project Authors](https://github.com/aliftype/amiri) | [SIL Open Font License 1.1](assets/Amiri-OFL.txt) |
| Noto Sans Arabic 2.010 | Copyright 2022 [The Noto Project Authors](https://github.com/notofonts/arabic) | [SIL Open Font License 1.1](assets/Noto-OFL.txt) |

Include the applicable copyright and full license with copies of the font files.

## Recitation audio

The player streams the selected reciter's recordings from the Al Quran Cloud CDN operated by Islamic Network. The repository contains the player and audio edition identifiers. The recordings remain on the provider's servers. [Al Quran Cloud documentation for streaming](https://alquran.cloud/cdn)

## ts-fsrs

`fsrs.js` is a minified copy of [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 6.0.1, used to schedule reviews. It is released under the MIT License; the copyright notice and licence text are kept at the top of the file.
