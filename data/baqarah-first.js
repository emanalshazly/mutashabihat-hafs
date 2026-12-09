/*

# PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK
#====================================================================
#
#  Tanzil Quran Text (Uthmani, Version 1.1)
#  Copyright (C) 2007-2026 Tanzil Project
#  License: Creative Commons Attribution 3.0
#
#  This copy of the Quran text is carefully produced, highly 
#  verified and continuously monitored by a group of specialists 
#  at Tanzil Project.
#
#  TERMS OF USE:
#
#  - Permission is granted to copy and distribute verbatim copies 
#    of this text, but CHANGING IT IS NOT ALLOWED.
#
#  - This Quran text can be used in any website or application, 
#    provided that its source (Tanzil Project) is clearly indicated, 
#    and a link is made to tanzil.net to enable users to keep
#    track of changes.
#
#  - This copyright notice shall be included in all verbatim copies 
#    of the text, and shall be reproduced appropriately in all files 
#    derived from or containing substantial portion of this text.
#
#  Please check updates at: http://tanzil.net/updates/
#
#====================================================================
	
*/
{
  const number = new Intl.NumberFormat('ar-EG', { useGrouping: false });
  function commentary(ref) {
    const [surah, ayah] = ref.split(':').map(Number);
    return {
      label: `المختصر في تفسير القرآن الكريم، معنى الآية ${number.format(ayah)} من سورة ${globalThis.QURAN_DATA.surahs[surah - 1]} (مركز تفسير)`,
      url: `https://quranenc.com/ar/browse/arabic_mokhtasar/${surah}/${ayah}#${ayah}`
    };
  }
  const pairs = [
    {
      a: "2:1", b: "3:1",
      anchorWordA: "الٓمٓ", anchorWordB: "الٓمٓ",
      unique: false,
      note: "بعد «الم» في البقرة وصف الكتاب بأنه هدى للمتقين، وفي آل عمران يأتي ذكر الله الحي القيوم.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٦، المسألة ٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/4",
      sources: ["2:1", "3:1", "2:2", "3:2"].map(commentary)
    },
    {
      a: "2:1", b: "29:1",
      anchorWordA: "الٓمٓ", anchorWordB: "الٓمٓ",
      unique: false,
      note: "تلي «الم» في البقرة الإشارة إلى الكتاب، وفي العنكبوت يأتي سؤال الناس عن حسبانهم أنهم يُتركون بقولهم آمنا.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٦، المسألة ٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/4",
      sources: ["2:1", "29:1", "2:2", "29:2"].map(commentary)
    },
    {
      a: "2:1", b: "30:1",
      anchorWordA: "الٓمٓ", anchorWordB: "الٓمٓ",
      unique: false,
      note: "بعد «الم» في البقرة يرد وصف الكتاب، وفي الروم يبدأ الخبر عن هزيمة الروم ثم غلبتهم بعد ذلك.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٦، المسألة ٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/4",
      sources: ["2:1", "30:1", "2:2", "30:2", "30:3"].map(commentary)
    },
    {
      a: "2:1", b: "31:1",
      anchorWordA: "الٓمٓ", anchorWordB: "الٓمٓ",
      unique: false,
      note: "تلي الحروف في البقرة عبارة «ذلك الكتاب»، وفي لقمان «تلك آيات الكتاب الحكيم».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٦، المسألة ٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/4",
      sources: ["2:1", "31:1", "2:2", "31:2"].map(commentary)
    },
    {
      a: "2:1", b: "32:1",
      anchorWordA: "الٓمٓ", anchorWordB: "الٓمٓ",
      unique: false,
      note: "بعد الحروف في البقرة يأتي «ذلك الكتاب»، وفي السجدة «تنزيل الكتاب» ثم نفي الريب فيه.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٦، المسألة ٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/4",
      sources: ["2:1", "32:1", "2:2", "32:2"].map(commentary)
    },
    {
      a: "2:1", b: "7:1",
      anchorWordA: "الٓمٓ", anchorWordB: "الٓمٓصٓ",
      unique: true, uniqueFor: "both",
      note: "تنتهي حروف فاتحة البقرة بالميم، وتأتي بعدها الصاد في فاتحة الأعراف.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٧، المسألة ٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/5",
      sources: ["2:1", "7:1"].map(commentary)
    },
    {
      a: "2:1", b: "13:1",
      anchorWordA: "الٓمٓ", anchorWordB: "الٓمٓر",
      unique: true, uniqueFor: "both",
      note: "تقتصر فاتحة البقرة على ألف ولام وميم. وفي الرعد تلي الميم راء، ثم يرد ذكر آيات الكتاب.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٧، المسألة ٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/5",
      sources: ["2:1", "13:1"].map(commentary)
    },
    {
      a: "2:2", b: "31:3",
      anchorWordA: "لِّلْمُتَّقِينَ", anchorWordB: "لِّلْمُحْسِنِينَ",
      unique: true, uniqueFor: "both",
      note: "ينتهي وصف الكتاب في البقرة بعبارة «هدى للمتقين»، وفي لقمان يرد الهدى مقرونًا بالرحمة للمحسنين.",
      source: "ابن جماعة، كشف المعاني في المتشابه من المثاني، ص ٨٨، المسألة ١٢ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1403/7",
      sources: ["2:2", "31:3"].map(commentary)
    },
    {
      a: "2:8", b: "4:38",
      anchorWordA: "وَبِٱلْيَوْمِ", anchorWordB: "وَلَا بِٱلْيَوْمِ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يدّعي المنافقون الإيمان بالله وباليوم الآخر. وفي النساء يصف الله المرائين بنفي الإيمان، ويتكرر النفي قبل اليوم الآخر.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٧، المسألة ٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/5",
      sources: ["2:8", "4:38"].map(commentary)
    },
    {
      a: "2:8", b: "9:29",
      anchorWordA: "وَبِٱلْيَوْمِ", anchorWordB: "وَلَا بِٱلْيَوْمِ",
      unique: true, uniqueFor: "both",
      note: "في دعوى الإيمان في البقرة اتصلت الواو بالباء في «وباليوم». وفي التوبة يأتي النفي «ولا باليوم» بعد نفي الإيمان بالله.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٦٧، المسألة ٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/5",
      sources: ["2:8", "9:29"].map(commentary)
    },
    {
      a: "2:9", b: "2:12",
      anchorWordA: "وَمَا يَشْعُرُونَ", anchorWordB: "وَلَـٰكِن لَّا يَشْعُرُونَ",
      unique: true, uniqueFor: "both",
      note: "خاتمة ذكر المخادعة «وما يشعرون»، وخاتمة بيان إفسادهم «ولكن لا يشعرون».",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٢٤، الموضع ٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/18",
      sources: ["2:9", "2:12"].map(commentary)
    },
    {
      a: "2:9", b: "2:13",
      anchorWordA: "يَشْعُرُونَ", anchorWordB: "يَعْلَمُونَ",
      unique: true, uniqueFor: "both",
      note: "عقب المخادعة جاء نفي الشعور، وعقب وصفهم المؤمنين بالسفه جاء نفي العلم.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٢٤، الموضع ٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/18",
      sources: ["2:9", "2:13"].map(commentary)
    },
    {
      a: "2:17", b: "2:20",
      anchorWordA: "أَضَآءَتْ", anchorWordB: "أَضَآءَ",
      unique: true, uniqueFor: "both",
      note: "في مثل النار الفعل مؤنث ويتبعه «ما حوله»، وفي مثل البرق الفعل مذكر ويتبعه «لهم».",
      source: "ابن جماعة، كشف المعاني في المتشابه من المثاني، ص ٩٠، المسألة ١٨ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1403/9",
      sources: ["2:17", "2:20"].map(commentary)
    },
    {
      a: "2:23", b: "11:13",
      anchorWordA: "بِسُورَةٍ", anchorWordB: "بِعَشْرِ",
      unique: true, uniqueFor: "both",
      note: "في البقرة جاء التحدي بسورة من مثله، وفي هود بعشر سور مثله مفتريات.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٢٦، الموضع ٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/20",
      sources: ["2:23", "11:13"].map(commentary)
    },
    {
      a: "2:25", b: "6:99",
      anchorWordA: "مُتَشَـٰبِهًا", anchorWordB: "مُشْتَبِهًا",
      unique: true, uniqueFor: "both",
      note: "في وصف ثمر الجنة في البقرة يرد «متشابهًا» بتاء قبل الشين. وفي آية إنزال الماء في الأنعام يرد في وصف الزيتون والرمان «مشتبهًا» بتاء بعد الشين، ثم «وغير متشابه».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١١٢، المسألة ١٠٩ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/50",
      sources: ["2:25", "6:99"].map(commentary)
    },
    {
      a: "2:25", b: "6:141",
      anchorWordA: "بِهِۦ مُتَشَـٰبِهًا", anchorWordB: "وَٱلرُّمَّانَ مُتَشَـٰبِهًا",
      unique: true, uniqueFor: "both",
      note: "في البقرة يرد «متشابهًا» في خبر ما يؤتى به أهل الجنة، ثم يبدأ ذكر أزواجهم. وفي آية إنشاء الجنات في الأنعام يرد اللفظ بعد ذكر الرمان وتليه عبارة «وغير متشابه».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١١٢، المسألة ١٠٩ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/50",
      sources: ["2:25", "6:141"].map(commentary)
    },
    {
      a: "2:29", b: "41:11",
      anchorWordA: "فَسَوَّىٰهُنَّ", anchorWordB: "دُخَانٌ",
      unique: true, uniqueFor: "both",
      note: "بعد الاستواء إلى السماء تذكر البقرة تسويتها سبع سماوات. وتصف آية فصلت حال السماء بأنها دخان.",
      source: "ابن جماعة، كشف المعاني في المتشابه من المثاني، ص ٩١، المسألة ٢١ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1403/10",
      sources: ["2:29", "41:11"].map(commentary)
    },
    {
      a: "2:29", b: "41:12",
      anchorWordA: "فَسَوَّىٰهُنَّ", anchorWordB: "فَقَضَىٰهُنَّ",
      unique: true, uniqueFor: "both",
      note: "تسبق «سبع سماوات» في البقرة كلمة «فسواهن»، وفي فصلت «فقضاهن» ثم يأتي ذكر اليومين.",
      source: "ابن جماعة، كشف المعاني في المتشابه من المثاني، ص ٣٢٤، المسألة ٣٨٩ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1403/243",
      sources: [...["2:29", "41:12"].map(commentary), { label: "ابن جماعة، كشف المعاني، المسألة ٢١، ترتيب خلق الأرض والسماء في البقرة وفصلت", url: "https://shamela.ws/book/1403/10" }]
    },
    {
      a: "2:30", b: "15:28",
      anchorWordA: "جَاعِلٌ", anchorWordB: "خَـٰلِقٌۢ",
      unique: true, uniqueFor: "both",
      note: "بعد خطاب الملائكة في البقرة يأتي «إني جاعل في الأرض خليفة». وفي الحجر يأتي «إني خالق بشرًا» ثم يذكر الصلصال والحمأ.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١٥٤، المسألة ٢٥٠ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/92",
      sources: ["2:30", "15:28"].map(commentary)
    },
    {
      a: "2:30", b: "38:71",
      anchorWordA: "جَاعِلٌ", anchorWordB: "خَـٰلِقٌۢ",
      unique: true, uniqueFor: "both",
      note: "يلي خطاب الملائكة في البقرة ذكر جعل الخليفة في الأرض، وفي ص يأتي ذكر خلق بشر من طين.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١٥٤، المسألة ٢٥٠ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/92",
      sources: ["2:30", "38:71"].map(commentary)
    },
    {
      a: "2:30", b: "6:165",
      anchorWordA: "خَلِيفَةً", anchorWordB: "خَلَـٰٓئِفَ",
      unique: true, uniqueFor: "both",
      note: "في قصة آدم في البقرة يرد المفرد «خليفة» بعد ذكر الأرض. وفي خاتمة الأنعام يأتي الجمع مضافًا إلى الأرض «خلائف الأرض».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١١٥، المسألة ١١٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/53",
      sources: ["2:30", "6:165"].map(commentary)
    },
    {
      a: "2:30", b: "10:14",
      anchorWordA: "خَلِيفَةً", anchorWordB: "خَلَـٰٓئِفَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يرد المفرد بعد «في الأرض»، وفي يونس يسبق الجمعُ «في الأرض» ويتبعه «من بعدهم».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١١٥، المسألة ١١٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/53",
      sources: ["2:30", "10:14"].map(commentary)
    },
    {
      a: "2:30", b: "35:39",
      anchorWordA: "خَلِيفَةً", anchorWordB: "خَلَـٰٓئِفَ",
      unique: true, uniqueFor: "both",
      note: "في خطاب الملائكة في البقرة يأتي «في الأرض خليفة». وفي فاطر يأتي «جعلكم خلائف في الأرض» بخطاب الجمع.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١١٥، المسألة ١١٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/53",
      sources: ["2:30", "35:39"].map(commentary)
    },
    {
      a: "2:34", b: "17:61",
      anchorWordA: "أَبَىٰ", anchorWordB: "قَالَ",
      unique: true, uniqueFor: "both",
      note: "بعد استثناء إبليس في البقرة تذكر الآية إباءه واستكباره. وفي الإسراء تنقل قوله في السجود لمن خُلق طينًا.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٠، المسألة ١٠ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/8",
      sources: ["2:34", "17:61"].map(commentary)
    },
    {
      a: "2:34", b: "18:50",
      anchorWordA: "أَبَىٰ", anchorWordB: "ٱلْجِنِّ",
      unique: true, uniqueFor: "both",
      note: "بعد استثناء إبليس تبدأ البقرة بوصف إبائه، وفي الكهف يرد «كان من الجن» ثم يذكر فسقه عن أمر ربه.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٠، المسألة ١٠ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/8",
      sources: ["2:34", "18:50"].map(commentary)
    },
    {
      a: "2:34", b: "20:116",
      anchorWordA: "أَبَىٰ", anchorWordB: "أَبَىٰ",
      unique: false,
      note: "بعد استثناء إبليس تقف آية طه عند «أبى»، وتمضي آية البقرة إلى ذكر استكباره وكفره.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٠، المسألة ١٠ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/8",
      sources: ["2:34", "20:116"].map(commentary)
    },
    {
      a: "2:34", b: "38:74",
      anchorWordA: "وَٱسْتَكْبَرَ", anchorWordB: "ٱسْتَكْبَرَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يرد «أبى واستكبر»، وفي ص يلي استثناء إبليس فعل «استكبر» مباشرة. ويتفق الموضعان في «وكان من الكافرين».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٠، المسألة ١٠ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/8",
      sources: ["2:34", "38:74"].map(commentary)
    },
    {
      a: "2:36", b: "7:24",
      anchorWordA: "وَقُلْنَا", anchorWordB: "قَالَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يسبق أمر الهبوط «وقلنا» بعد ذكر زلة آدم وزوجه، وفي الأعراف تبدأ الآية «قال اهبطوا». وتتفق التتمة من «بعضكم» إلى «حين».",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٣٠، الموضع ٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/24",
      sources: ["2:36", "7:24"].map(commentary)
    },
    {
      a: "2:36", b: "20:123",
      anchorWordA: "ٱهْبِطُوا۟", anchorWordB: "ٱهْبِطَا",
      unique: true, uniqueFor: "both",
      note: "في البقرة يأتي أمر الهبوط للجمع قبل ذكر العداوة. وفي طه يأتي للمثنى ويتبعه «منها جميعًا» ثم تذكر العداوة.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٣٠، الموضع ٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/24",
      sources: ["2:36", "20:123"].map(commentary)
    },
    {
      a: "2:38", b: "7:24",
      anchorWordA: "جَمِيعًا", anchorWordB: "عَدُوٌّ",
      unique: true, uniqueFor: "both",
      note: "بعد أمر الهبوط في البقرة يأتي «منها جميعًا» ثم الوعد بالهدى، وفي الأعراف تبدأ التتمة بذكر العداوة بين بعضهم وبعض.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٣٠، الموضع ٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/24",
      sources: ["2:38", "7:24"].map(commentary)
    },
    {
      a: "2:45", b: "2:153",
      anchorWordA: "ٱلْخَـٰشِعِينَ", anchorWordB: "ٱلصَّـٰبِرِينَ",
      unique: true, uniqueFor: "both",
      note: "بعد الأمر بالاستعانة بالصبر والصلاة، تذكر الآية الأولى ثقل الصلاة إلا على الخاشعين، وتذكر الثانية معيّة الله للصابرين.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٣٢، الموضع ٩ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/26",
      sources: ["2:45", "2:153"].map(commentary)
    },
    {
      a: "2:47", b: "2:122",
      anchorWordA: "ٱلْعَـٰلَمِينَ", anchorWordB: "ٱلْعَـٰلَمِينَ",
      unique: false,
      note: "يتطابق النداء والتذكير بالتفضيل. يسبق الأول وصف الذين يوقنون بلقاء ربهم، ويسبق الثاني ذكر الذين آتاهم الله الكتاب يتلونه حق تلاوته.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٨، المسألة ٢٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/16",
      sources: ["2:47", "2:122", "2:46", "2:121"].map(commentary)
    },
    {
      a: "2:57", b: "7:160",
      anchorWordA: "عَلَيْكُمُ", anchorWordB: "عَلَيْهِمُ",
      unique: true, uniqueFor: "both",
      note: "في البقرة جاء التذكير بتظليل الغمام بخطاب «عليكم»، وفي الأعراف بضمير الغائب «عليهم». وتنتهي الآيتان بقوله تعالى «ولكن كانوا أنفسهم يظلمون».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٢، المسألة ١٦ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/10",
      sources: ["2:57", "7:160"].map(commentary)
    },
    {
      a: "2:61", b: "3:112",
      anchorWordA: "ٱلنَّبِيِّـۧنَ", anchorWordB: "ٱلْأَنۢبِيَآءَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة «ويقتلون النبيين بغير الحق»، وفي آل عمران في آية ضرب الذلة «ويقتلون الأنبياء بغير حق».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٤، المسألة ١٩ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/12",
      sources: ["2:61", "3:112"].map(commentary)
    },
    {
      a: "2:61", b: "3:181",
      anchorWordA: "ٱلنَّبِيِّـۧنَ", anchorWordB: "ٱلْأَنۢبِيَآءَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة جاء الفعل «ويقتلون» وبعده «النبيين بغير الحق»، وفي خبر الذين قالوا إن الله فقير في آل عمران يرد «وقتلهم الأنبياء بغير حق».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٤، المسألة ١٩ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/12",
      sources: ["2:61", "3:181"].map(commentary)
    },
    {
      a: "2:61", b: "4:155",
      anchorWordA: "ٱلنَّبِيِّـۧنَ", anchorWordB: "ٱلْأَنۢبِيَآءَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة «ويقتلون النبيين بغير الحق»، وفي سياق نقض الميثاق في النساء يرد «وقتلهم الأنبياء بغير حق».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٤، المسألة ١٩ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/12",
      sources: ["2:61", "4:155"].map(commentary)
    },
    {
      a: "2:63", b: "2:93",
      anchorWordA: "وَٱذْكُرُوا۟", anchorWordB: "وَٱسْمَعُوا۟",
      unique: true, uniqueFor: "both",
      note: "بعد أخذ الميثاق ورفع الطور وقوله «خذوا ما آتيناكم بقوة» يأتي في الموضع الأول أمر الذكر، وفي الثاني أمر السمع ثم جوابهم.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٤٥، الموضع ١٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/39",
      sources: ["2:63", "2:93"].map(commentary)
    },
    {
      a: "2:63", b: "7:171",
      anchorWordA: "ٱلطُّورَ", anchorWordB: "ٱلْجَبَلَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يذكر رفع الطور فوق المخاطَبين، وفي الأعراف يذكر نتق الجبل فوقهم كأنه ظلة. وتتفق التتمة من «خذوا» إلى «تتقون».",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٤٥، الموضع ١٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/39",
      sources: ["2:63", "7:171"].map(commentary)
    },
    {
      a: "2:93", b: "7:171",
      anchorWordA: "وَٱسْمَعُوا۟", anchorWordB: "وَٱذْكُرُوا۟",
      unique: true, uniqueFor: "both",
      note: "بعد «خذوا ما آتيناكم بقوة» يأتي في البقرة الأمر بالسمع ثم يذكر جوابهم، وفي الأعراف الأمر بذكر ما فيه.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٤٥، الموضع ١٧ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/39",
      sources: ["2:93", "7:171"].map(commentary)
    },
    {
      a: "2:80", b: "2:203",
      anchorWordA: "مَّعْدُودَةً", anchorWordB: "مَّعْدُودَٰتٍ",
      unique: true, uniqueFor: "both",
      note: "في دعوى قصر مدة مس النار جاء النعت «معدودة»، وفي ذكر أيام الحج جاء «في أيام معدودات».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢١ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:80", "2:203"].map(commentary)
    },
    {
      a: "2:80", b: "22:28",
      anchorWordA: "مَّعْدُودَةً", anchorWordB: "مَّعْلُومَـٰتٍ",
      unique: true, uniqueFor: "both",
      note: "في البقرة تُوصف الأيام التي ادعوا أن النار تمسهم فيها بأنها «معدودة»، وفي الحج يُذكر اسم الله في أيام «معلومات».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢١ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:80", "22:28"].map(commentary)
    },
    {
      a: "2:94", b: "62:6",
      anchorWordA: "خَالِصَةً", anchorWordB: "أَوْلِيَآءُ",
      unique: true, uniqueFor: "both",
      note: "يتفق الأمر بتمني الموت في ختام الآيتين. في البقرة تسبقه دعوى اختصاصهم بالدار الآخرة، وفي الجمعة دعوى أنهم أولياء لله من دون الناس.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢٢ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:94", "62:6"].map(commentary)
    },
    {
      a: "2:100", b: "16:75",
      anchorWordA: "يُؤْمِنُونَ", anchorWordB: "يَعْلَمُونَ",
      unique: true, uniqueFor: "both",
      note: "بعد ذكر نبذ العهد في البقرة يأتي نفي الإيمان، وبعد مثل العبد المملوك ومن رزقه الله في النحل يأتي نفي العلم.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:100", "16:75"].map(commentary)
    },
    {
      a: "2:100", b: "16:101",
      anchorWordA: "يُؤْمِنُونَ", anchorWordB: "يَعْلَمُونَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يتبع «بل أكثرهم» نفي الإيمان، وفي آية تبديل الآية في النحل يتبعها نفي العلم.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:100", "16:101"].map(commentary)
    },
    {
      a: "2:100", b: "21:24",
      anchorWordA: "يُؤْمِنُونَ", anchorWordB: "يَعْلَمُونَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة تنتهي الآية بنفي الإيمان. وفي الأنبياء يأتي بعد «بل أكثرهم» نفي العلم بالحق ثم وصف الإعراض.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:100", "21:24"].map(commentary)
    },
    {
      a: "2:100", b: "27:61",
      anchorWordA: "يُؤْمِنُونَ", anchorWordB: "يَعْلَمُونَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة ينتهي ذكر نبذ العهد بقوله «بل أكثرهم لا يؤمنون»، وفي النمل ينتهي ذكر جعل الأرض قرارًا بقوله «بل أكثرهم لا يعلمون».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:100", "27:61"].map(commentary)
    },
    {
      a: "2:100", b: "29:63",
      anchorWordA: "يُؤْمِنُونَ", anchorWordB: "يَعْقِلُونَ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يأتي بعد «بل أكثرهم» نفي الإيمان، وفي العنكبوت بعد الإقرار بأن الله ينزل المطر ويحيي الأرض يأتي نفي العقل.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:100", "29:63"].map(commentary)
    },
    {
      a: "2:100", b: "31:25",
      anchorWordA: "يُؤْمِنُونَ", anchorWordB: "يَعْلَمُونَ",
      unique: true, uniqueFor: "both",
      note: "يلي «بل أكثرهم» في البقرة نفي الإيمان عقب نبذ العهد، وفي لقمان نفي العلم عقب إقرارهم بأن الله خلق السماوات والأرض.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:100", "31:25"].map(commentary)
    },
    {
      a: "2:100", b: "39:29",
      anchorWordA: "يُؤْمِنُونَ", anchorWordB: "يَعْلَمُونَ",
      unique: true, uniqueFor: "both",
      note: "بعد «بل أكثرهم» في البقرة يرد نفي الإيمان، وفي الزمر بعد مثل الرجل الذي فيه شركاء والرجل السالم لرجل يرد نفي العلم.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٧٦، المسألة ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/14",
      sources: ["2:100", "39:29"].map(commentary)
    },
    {
      a: "2:116", b: "10:68",
      anchorWordA: "وَٱلْأَرْضِ", anchorWordB: "وَمَا فِى ٱلْأَرْضِ",
      unique: true, uniqueFor: "both",
      note: "بعد نفي اتخاذ الولد تأتي في البقرة «بل له» وتُعطف الأرض على السماوات. وفي يونس يأتي «هو الغني» ثم تتكرر «ما» قبل ذكر الأرض.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١٤١، المسألة ١٩٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/79",
      sources: [...["2:116", "10:68"].map(commentary), { label: "الكرماني، أسرار التكرار، المسألة ١٩٩، صدر الآية في يونس والبقرة وقراءة ابن عامر", url: "https://shamela.ws/book/3580/80" }]
    },
    {
      a: "2:120", b: "3:73",
      anchorWordA: "هُدَى ٱللَّهِ هُوَ ٱلْهُدَىٰ", anchorWordB: "ٱلْهُدَىٰ هُدَى ٱللَّهِ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يأتي «هدى الله» أولًا ويفصل «هو» قبل «الهدى». وفي آل عمران يأتي «الهدى» ثم «هدى الله».",
      source: "الكرماني، أسرار التكرار في القرآن، ص ٩٢، المسألة ٦٢ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/30",
      sources: ["2:120", "3:73"].map(commentary)
    },
    {
      a: "2:125", b: "22:26",
      anchorWordA: "وَٱلْعَـٰكِفِينَ", anchorWordB: "وَٱلْقَآئِمِينَ",
      unique: true, uniqueFor: "both",
      note: "بعد الأمر بتطهير البيت للطائفين يأتي في البقرة ذكر العاكفين، وفي الحج ذكر القائمين، ثم يرد الركع السجود في الموضعين.",
      source: "الكرماني، أسرار التكرار في القرآن، ص ١٨٢، المسألة ٣٢٤ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/3580/120",
      sources: ["2:125", "22:26"].map(commentary)
    },
    {
      a: "2:129", b: "2:151",
      anchorWordA: "ءَايَـٰتِكَ", anchorWordB: "ءَايَـٰتِنَا",
      unique: true, uniqueFor: "both",
      note: "في الدعاء يتلو الرسول عليهم «آياتك»، ثم يرد التعليم قبل التزكية. وفي خطاب الامتنان يتلو عليهم «آياتنا»، وتسبق التزكيةُ التعليمَ، ثم يذكر تعليمهم ما لم يكونوا يعلمون.",
      source: "الطبري، جامع البيان، تحقيق التركي، ج ٢، ص ٦٩٢، تفسير البقرة ١٥١ ومقابلتها بدعاء البقرة ١٢٩ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/7798/1600",
      sources: ["2:129", "2:151"].map(commentary)
    },
    {
      a: "2:129", b: "3:164",
      anchorWordA: "ءَايَـٰتِكَ", anchorWordB: "ءَايَـٰتِهِۦ",
      unique: true, uniqueFor: "both",
      note: "في دعاء إبراهيم وإسماعيل في البقرة يرد تعليم الكتاب والحكمة قبل التزكية. وفي آل عمران يرد ذكر التزكية قبل التعليم في وصف بعثة الرسول.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٥١، الموضع ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/45",
      sources: ["2:129", "3:164"].map(commentary)
    },
    {
      a: "2:129", b: "62:2",
      anchorWordA: "ءَايَـٰتِكَ", anchorWordB: "ءَايَـٰتِهِۦ",
      unique: true, uniqueFor: "both",
      note: "في البقرة يأتي في الدعاء تعليم الكتاب والحكمة ثم التزكية. وفي الجمعة يأتي في خبر بعثة الرسول إلى الأميين ذكر التزكية ثم التعليم.",
      source: "ابن الزبير الغرناطي، ملاك التأويل، ج ١، ص ٥١، الموضع ٢٣ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1419/45",
      sources: ["2:129", "62:2"].map(commentary)
    },
    {
      a: "2:129", b: "9:128",
      anchorWordA: "مِّنْهُمْ", anchorWordB: "مِّنْ أَنفُسِكُمْ",
      unique: true, uniqueFor: "both",
      note: "في دعاء البقرة يُسأل الله أن يبعث فيهم رسولًا «منهم»، وفي التوبة يُخبر المخاطَبون بمجيء رسول «من أنفسكم».",
      source: "ابن جماعة، كشف المعاني في المتشابه من المثاني، ص ١٠٦، المسألة ٤٤ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1403/25",
      sources: ["2:129", "9:128"].map(commentary)
    },
    {
      a: "2:134", b: "2:141",
      anchorWordA: "يَعْمَلُونَ", anchorWordB: "يَعْمَلُونَ",
      unique: false,
      note: "تتطابق الآيتان. قبل الأولى سؤال يعقوب أبناءه عمّا يعبدون من بعده، وقبل الثانية سؤال أهل الكتاب عن ملّة إبراهيم وإسماعيل وإسحاق ويعقوب والأسباط.",
      source: "ابن جماعة، كشف المعاني في المتشابه من المثاني، ص ١٠٦، المسألة ٤٥ (المكتبة الشاملة)",
      url: "https://shamela.ws/book/1403/25",
      sources: ["2:134", "2:141", "2:133", "2:140"].map(commentary)
    },
  ];
  globalThis.QURAN_LESSONS.parallels.push(...pairs);
}
