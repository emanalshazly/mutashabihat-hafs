(function (global) {
  "use strict";

  const readers = [
    ["ar.husary", "محمود خليل الحصري", 64],
    ["ar.minshawimujawwad", "محمد صديق المنشاوي · مجوّد", 64],
    ["ar.mahermuaiqly", "ماهر المعيقلي", 128],
    ["ar.alafasy", "مشاري راشد العفاسي", 128],
    ["ar.abdulbasitmurattal", "عبد الباسط عبد الصمد", 64],
    ["ar.abdurrahmaansudais", "عبد الرحمن السديس", 64]
  ];
  const repeats = [["1", "مرة واحدة"], ["3", "٣ مرات"], ["5", "٥ مرات"], ["10", "١٠ مرات"], ["loop", "حتى أوقف التلاوة"]];
  const prefKey = "mutashabihat.audio.v1";
  const number = new Intl.NumberFormat("ar-EG", { useGrouping: false });
  let versesBySurah;
  let current;

  function verseIndex() {
    if (!versesBySurah) {
      versesBySurah = new Map();
      // The CDN numbers the Hafs verses consecutively across surah boundaries.
      global.QURAN_DATA.verses.forEach(([s, a], index) => {
        if (!versesBySurah.has(s)) versesBySurah.set(s, []);
        versesBySurah.get(s)[a] = index + 1;
      });
    }
    return versesBySurah;
  }
  function audioUrl(s, a, readerId) {
    const reader = readers.find(row => row[0] === readerId);
    const serial = verseIndex().get(s)?.[a];
    if (!reader || !serial) throw new RangeError("Unknown verse or reciter");
    return "https://cdn.islamic.network/quran/audio/" + reader[2] + "/" + reader[0] + "/" + serial + ".mp3";
  }
  function preferences() {
    let saved;
    try { saved = JSON.parse(global.localStorage.getItem(prefKey)); } catch {}
    return {
      reader: readers.some(row => row[0] === saved?.reader) ? saved.reader : readers[0][0],
      repeat: repeats.some(row => row[0] === saved?.repeat) ? saved.repeat : "1"
    };
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function choice(labelText, options, selected) {
    const label = element("label", "field-label", labelText);
    const holder = element("span", "select-wrap");
    const select = element("select");
    options.forEach(([value, text]) => select.add(new Option(text, value)));
    select.value = String(selected);
    holder.append(select);
    label.append(holder);
    return { label, select };
  }
  function button(text, primary) {
    const node = element("button", primary ? "btn primary" : "btn", text);
    node.type = "button";
    return node;
  }
  function stop() {
    if (current) current.finish("");
  }
  function player(verse) {
    const box = element("div", "recitation-player");
    const saved = preferences();
    const reader = choice("القارئ", readers, saved.reader);
    const repeat = choice("عدد مرات الاستماع", repeats, saved.repeat);
    const settings = element("div", "recitation-fields");
    settings.append(reader.label, repeat.label);
    const play = button("استمع إلى الآية", true);
    const halt = button("إيقاف التلاوة");
    halt.hidden = true;
    const status = element("p", "hint audio-status");
    status.setAttribute("role", "status");
    const actions = element("div", "actions");
    actions.append(play, halt);
    box.append(settings, actions, status);
    const stopHere = () => { if (current?.host === box) stop(); };
    settings.addEventListener("change", () => {
      stopHere();
      status.textContent = "";
      try { global.localStorage.setItem(prefKey, JSON.stringify({ reader: reader.select.value, repeat: repeat.select.value })); } catch {}
    });
    halt.addEventListener("click", () => { stopHere(); play.focus(); });
    play.addEventListener("click", () => {
      if (current?.host === box) {
        current.toggle();
        return;
      }
      stop();
      const media = new Audio();
      const total = repeat.select.value === "loop" ? Infinity : Number(repeat.select.value);
      let round = 1;
      let paused = false;
      let sequence = 0;
      const observer = new MutationObserver(() => { if (!box.isConnected) stopHere(); });

      function finish(message) {
        if (current?.media !== media) return;
        current = null;
        observer.disconnect();
        media.onended = media.onerror = media.onplaying = null;
        media.pause();
        media.removeAttribute("src");
        media.load();
        status.textContent = message;
        play.textContent = "استمع إلى الآية";
        halt.hidden = true;
      }
      function failure() { finish("تعذّر تشغيل التلاوة. تحقّق من الاتصال ثم أعد المحاولة، أو اختَر قارئًا آخر."); }
      function run() {
        const attempt = ++sequence;
        paused = false;
        play.textContent = "إيقاف مؤقت";
        halt.hidden = false;
        status.textContent = "جارٍ تحميل التلاوة…";
        media.play().catch(() => { if (current?.media === media && attempt === sequence) failure(); });
      }
      function toggle() {
        if (paused) { run(); return; }
        sequence++;
        paused = true;
        media.pause();
        play.textContent = "استئناف التلاوة";
        status.textContent = "التلاوة متوقفة مؤقتًا.";
      }
      current = { media, host: box, toggle, finish };
      observer.observe(document.body, { childList: true, subtree: true });
      media.onerror = failure;
      media.onplaying = () => {
        if (!paused && current?.media === media) {
          status.textContent = "الاستماع " + number.format(round) + (total === Infinity ? "" : " من " + number.format(total));
        }
      };
      media.onended = () => {
        if (current?.media !== media) return;
        if (round >= total) { finish("اكتمل الاستماع."); return; }
        round++;
        media.currentTime = 0;
        if (!paused) run();
      };
      media.preload = "none";
      media.src = audioUrl(verse.s, verse.a, reader.select.value);
      run();
    });
    return box;
  }
  function controls(verse) {
    const details = element("details", "verse-audio");
    const summary = element("summary", "", "الاستماع إلى الآية وتكرارها");
    details.append(summary);
    let widget;
    details.addEventListener("toggle", () => {
      if (details.open && !widget) {
        widget = player(verse);
        details.append(widget);
      } else if (!details.open && current?.host === widget && widget) {
        stop();
      }
    });
    return details;
  }
  function library(engine, startRecall) {
    const section = element("section", "panel directory-panel audio-library");
    section.append(element("h1", "page-title", "مكتبة التلاوات"));
    const sections = engine.availableScopes("surah").map(row => [String(row.value), row.label]);
    const surah = choice("السورة", sections, "1");
    const ayah = choice("الآية", [], "");
    const settings = element("div", "recitation-fields");
    settings.append(surah.label, ayah.label);
    const selected = element("div", "audio-selection");
    const credit = element("a", "text-link", "مصدر التلاوات · Al Quran Cloud");
    credit.href = "https://alquran.cloud/cdn";
    credit.target = "_blank";
    credit.rel = "noopener noreferrer";
    function show() {
      stop();
      const verse = engine.getVerse(surah.select.value + ":" + ayah.select.value);
      if (!verse) throw new RangeError("Unknown verse");
      const title = element("h2", "", "سورة " + verse.surahName + " · الآية " + number.format(verse.a));
      const text = element("p", "quran", verse.text);
      const card = element("div", "verse-box");
      card.append(title, text);
      selected.replaceChildren(card, player(verse));
      if (startRecall) {
        const recall = button("اتلُ الآية من حفظك");
        recall.addEventListener("click", () => startRecall(verse));
        selected.append(recall);
      }
    }
    function chooseSurah() {
      ayah.select.replaceChildren();
      verseIndex().get(Number(surah.select.value)).forEach((serial, a) => {
        ayah.select.add(new Option(number.format(a), String(a)));
      });
      show();
    }
    surah.select.addEventListener("change", chooseSurah);
    ayah.select.addEventListener("change", show);
    section.append(settings, selected, credit);
    chooseSurah();
    return section;
  }
  global.QuranAudio = { controls, library, stop, audioUrl };
  global.addEventListener("pagehide", stop);
})(globalThis);
