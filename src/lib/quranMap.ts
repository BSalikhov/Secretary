// How the Quran is divided: surahs, the 30 parts and the 604 pages of the Madinah mushaf.
// Numbers and Arabic names are from Tanzil's metadata (tanzil.net, CC BY); other names are from QuranEnc.com.
// A verse is known by its place in the whole, from 1 to 6236.
const list = (s: string) => s.trim().split(/\s*\|\s*/)
const numbers = (s: string) => s.trim().split(/\s+/).map(Number)

/** Verses in each surah. */
export const COUNTS = numbers(`
  7 286 200 176 120 165 206 75 129 109 123 111 43 52 99 128 111 110 98 135 112 78 118 64 77 227 93 88 69 60 34 30 73 54 45 83 182 88 75 85 54 53 89 59 37 35 38 29 18 45 60 49 62 55
  78 96 29 22 24 13 14 11 11 18 12 12 30 52 52 44 28 28 20 56 40 31 50 40 46 42 29 19 36 25 22 17 19 26 30 20 15 21 11 8 8 19 5 8 8 11 11 8 3 9 5 4 7 3 6 3 5 4 5 6`)
/** The first verse of each part. */
export const PARTS = numbers(`
  1 149 260 386 517 641 751 900 1042 1201 1328 1479 1649 1803 2030 2215 2484 2674 2876 3215 3386 3564 3733 4090 4265 4511 4706 5105 5242 5673`)
/** Verses on each page but the last. */
const ON_PAGE = numbers(`
  7 5 11 8 5 8 11 9 4 8 7 7 5 5 8 4 7 7 7 8 7 4 8 10 6 7 5 5 4 6 6 8 5 4 5 6 3 4 8 3 4 4 3 5 5 5 7 1 4 9 6 7 7 8 8 7 9 9 7 6 8 9 8 7 6 11 8 8 5 4 8 8 7 6 8 6 6 5 3 5 4 3 7 4 7 7 8 6
  9 5 7 5 3 7 4 8 8 6 7 6 7 7 8 8 5 3 3 4 4 4 6 8 5 5 4 5 7 7 6 6 6 7 6 8 5 5 7 8 10 9 8 9 8 7 9 5 8 9 4 7 9 8 6 7 6 5 4 5 6 8 11 11 8 7 6 8 6 10 6 8 6 8 9 16 10 7 6 6 6 4 4 7 8 9 8
  11 8 8 9 8 7 5 7 9 8 6 6 7 7 6 5 5 4 7 7 7 7 4 7 7 7 6 7 5 6 5 7 6 8 6 5 8 9 11 8 9 8 10 9 9 8 7 7 9 9 8 8 9 9 10 7 9 11 9 10 10 8 8 7 6 9 11 6 9 8 9 8 8 5 8 5 10 6 8 6 5 8 6 9 9
  10 15 16 20 19 20 15 8 12 8 8 12 10 8 7 8 6 9 8 8 10 7 10 10 11 11 9 8 9 11 10 8 11 11 5 7 7 11 8 8 13 9 14 13 11 14 13 13 13 12 19 15 25 14 13 12 11 11 15 12 10 10 14 11 9 13 15 9
  9 11 11 5 10 8 7 8 8 9 9 8 6 17 10 15 17 15 15 15 14 10 10 7 4 5 7 10 5 3 5 9 9 12 11 12 12 10 19 20 21 23 28 25 23 24 23 21 13 9 13 9 11 8 13 12 10 8 8 7 7 8 7 9 11 7 7 10 8 9 7 8
  7 7 11 11 10 9 8 9 9 10 11 8 9 6 11 9 10 6 9 7 8 5 8 7 4 8 11 7 7 8 9 8 9 9 8 7 12 8 6 13 15 13 14 16 13 24 27 25 26 24 27 29 16 10 16 19 22 10 5 11 10 9 7 9 11 7 8 9 9 8 7 9 9 8
  11 8 11 9 9 9 8 8 10 5 7 9 13 7 12 12 11 14 13 13 16 18 21 20 13 9 10 10 9 6 8 7 11 8 10 9 9 6 8 5 5 7 7 15 20 16 24 21 23 17 18 26 18 24 21 22 22 24 27 27 34 26 23 8 7 6 5 6 5 10
  4 6 7 8 5 6 7 9 8 7 7 9 9 5 7 7 5 12 14 19 27 18 26 28 29 15 18 13 15 19 18 30 28 26 20 25 31 30 25 31 42 29 25 28 27 22 32 30 23 27 29 26 27 12 18 21 17 14 14`)
export const NAMES = {
  ar: list(`
  الفاتحة | البقرة | آل عمران | النساء | المائدة | الأنعام | الأعراف | الأنفال | التوبة | يونس | هود | يوسف | الرعد | ابراهيم | الحجر | النحل | الإسراء | الكهف |
  مريم | طه | الأنبياء | الحج | المؤمنون | النور | الفرقان | الشعراء | النمل | القصص | العنكبوت | الروم | لقمان | السجدة | الأحزاب | سبإ | فاطر | يس | الصافات | ص |
  الزمر | غافر | فصلت | الشورى | الزخرف | الدخان | الجاثية | الأحقاف | محمد | الفتح | الحجرات | ق | الذاريات | الطور | النجم | القمر | الرحمن | الواقعة | الحديد |
  المجادلة | الحشر | الممتحنة | الصف | الجمعة | المنافقون | التغابن | الطلاق | التحريم | الملك | القلم | الحاقة | المعارج | نوح | الجن | المزمل | المدثر | القيامة |
  الانسان | المرسلات | النبإ | النازعات | عبس | التكوير | الإنفطار | المطففين | الإنشقاق | البروج | الطارق | الأعلى | الغاشية | الفجر | البلد | الشمس | الليل |
  الضحى | الشرح | التين | العلق | القدر | البينة | الزلزلة | العاديات | القارعة | التكاثر | العصر | الهمزة | الفيل | قريش | الماعون | الكوثر | الكافرون | النصر |
  المسد | الإخلاص | الفلق | الناس`),
  en: list(`
  Al-Fātihah | Al-Baqarah | Āl-‘Imrān | An-Nisā’ | Al-Mā’idah | Al-An‘ām | Al-A‘rāf | Al-Anfāl | At-Tawbah | Yūnus | Hūd | Yūsuf | Ar-Ra‘d | Ibrāhīm | Al-Hijr |
  An-Nahl | Al-Isrā’ | Al-Kahf | Maryam | Tā-ha | Al-Anbiyā’ | Al-Hajj | Al-Mu’minūn | An-Noor | Al-Furqān | Ash-Shu‘arā’ | An-Naml | Al-Qasas | Al-‘Ankabūt |
  Ar-Rūm | Luqmān | As-Sajdah | Al-Ahzāb | Saba’ | Fātir | Yā-Sīn | As-Sāffāt | Sād | Az-Zumar | Ghāfir | Fussilat | Ash-Shūra | Az-Zukhruf | Ad-Dukhān |
  Al-Jāthiyah | Al-Ahqāf | Muhammad | Al-Fath | Al-Hujurāt | Qāf | Adh-Dhāriyāt | At-Toor | An-Najm | Al-Qamar | Ar-Rahmān | Al-Wāqi‘ah | Al-Hadīd | Al-Mujādalah |
  Al-Hashr | Al-Mumtahanah | As-Saff | Al-Jumu‘ah | Al-Munāfiqūn | At-Taghābun | At-Talāq | At-Tahrīm | Al-Mulk | Al-Qalam | Al-Hāqqah | Al-Ma‘ārij | Nūh |
  Al-Jinn | Al-Muzzammil | Al-Muddaththir | Al-Qiyāmah | Al-Insān | Al-Mursalāt | An-Naba’ | An-Nāzi‘āt | ‘Abasa | At-Takwīr | Al-Infitār | Al-Mutaffifīn |
  Al-Inshiqāq | Al-Burūj | At-Tāriq | Al-A‘lā | Al-Ghāshiyah | Al-Fajr | Al-Balad | Ash-Shams | Al-Layl | Ad-Duhā | Ash-Sharh | At-Teen | Al-‘Alaq | Al-Qadr |
  Al-Bayyinah | Az-Zalzalah | Al-‘Ādiyāt | Al-Qāri‘ah | At-Takāthur | Al-‘Asr | Al-Humazah | Al-Feel | Quraysh | Al-Mā‘ūn | Al-Kawthar | Al-Kāfirūn | An-Nasr |
  Al-Masad | Al-Ikhlās | Al-Falaq | An-Nās`),
  ru: list(`
  Открывающая | Корова | Семейство ‘Имрана | Женщины | Трапеза | Скот | Преграды | Трофеи | Покаяние | Пророк Юнус | Пророк Худ | Пророк Юсуф | Гром |
  Пророк Ибрахим | Аль-Хиджр | Пчёлы | Ночное путешествие | Пещера | Марьям | Та. Ха. | Пророки | Хадж | Верующие | Свет | Различение | Поэты | Муравьи |
  Повествование | Паук | Ромеи | Лукман | Преклонение ниц | Союзные племена | Царство Саба | Изначально сотворивший | Йа. Син | Выстроившиеся рядами | Сад | Толпы |
  Прощающий | Разъяснены | Совет | Украшения | Дым | Коленопреклонённая | Аль-Ахкаф | Пророк Мухаммад | Победа | Комнаты | Каф | Рассеивающие | Гора | Звезда |
  Луна | Всемилостивый | Событие | Железо | Пререкающаяся | Сбор | Испытуемая | Ряд | Пятница | Лицемеры | Взаимный убыток | Развод | Запрещение | Владычество |
  Писчее перо | Неминуемое | Ступени возвышения | Пророк Нух | Джинны | Закутавшийся | Укрывшийся | Воскресение | Человек | Посылаемые | Весть | Вырывающие |
  Нахмурился | Сворачивание | Раскалывание | Уменьшающие меру и вес | Раскалывание | Созвездия | Ночной путник | Высочайший | Покрывающее | Заря | Город Мекка |
  Солнце | Ночь | Утреннее время | Раскрытие груди | Смоковница | Сгусток крови | Предопределение | Ясное доказательство | Землетрясение | Мчащиеся | Поражающее |
  Стремление к приумножению | Предвечерье | Хулители | Слон | Курайшиты | Малая помощь | Аль-Каусар | Отвергшие веру | Помощь | Верёвка из пальмовых волокон |
  Искренность | Рассвет | Люди`),
  uz: list(`
  Fotiha | Baqara | Oli Imron | Niso | Moida | Anʼom | Aʼrof | Anfol | Tavba | Yunus | Hud | Yusuf | Raʼd | Ibrohim | Hijr | Nahl | Isroʼ | Kahf | Maryam | Toha |
  Anbiyo | Haj | Möʼminun | Nur | Furqon | Şuʼaro | Naml | Qasas | Ankabut | Rum | Luqmon | Sajda | Ahzob | Sabaʼ | Fotir | Yosin | Soffot | Sod | Zumar | Ğofir |
  Fussilat | Şöro | Zuxruf | Duxon | Josiya | Ahqof | Muhammad | Fath | Hujurot | Qof | Zoriyot | Tur | Najm | Qamar | Ar-Rahmon | Voqeʼa | Hadid | Mujodala |
  Haşr | Mumtahana | Soff | Jumʼa | Munofiqun | Tağobun | Taloq | Tahrim | Mulk | Qalam | Al-Haaqqah | Maʼorij | Nuh | Jin | Muzzammil | Muddassir | Qiyomat |
  Inson | Mursalot | Nabaʼ | Noziʼot | Abasa | Takvir | Infitor | Mutoffifiyn | Inşiqoq | Buruj | Toriq | Aʼlo | Ğoşiya | Fajr | Balad | Şams | Layl | Zuho |
  Inşiroh | Tiyn | Alaq | Qadr | Bayyina | Zalzala | Val-Odiyot | Qoriʼa | Takosur | Asr | Humaza | Fil | Qurayş | Moun | Kavsar | Kofirun | Nasr | Masad | Ixlos |
  Falaq | Nos`),
}
/** Uzbek names as QuranEnc writes them, for the search. Those above are the same in the new letters. */
export const UZ_CYRILLIC = list(`
  Фотиҳа | Бақара | Оли Имрон | Нисо | Моида | Анъом | Аъроф | Анфол | Тавба | Юнус | Ҳуд | Юсуф | Раъд | Иброҳим | Ҳижр | Наҳл | Исроъ | Каҳф | Марям | Тоҳа |
  Анбиё | Ҳаж | Мўъминун | Нур | Фурқон | Шуъаро | Намл | Қасас | Анкабут | Рум | Луқмон | Сажда | Аҳзоб | Сабаъ | Фотир | Ёсин | Соффот | Сод | Зумар | Ғофир |
  Фуссилат | Шўро | Зухруф | Духон | Жосия | Аҳқоф | Муҳаммад | Фатҳ | Ҳужурот | Қоф | Зориёт | Тур | Нажм | Қамар | ар-Раҳмон | Воқеъа | Ҳадид | Мужодала | Ҳашр |
  Мумтаҳана | Софф | Жумъа | Мунофиқун | Тағобун | Талоқ | Таҳрим | Мулк | Қалам | ал-Ҳааққаҳ | Маъориж | Нуҳ | Жин | Муззаммил | Муддассир | Қиёмат | Инсон |
  Мурсалот | Набаъ | Нозиъот | Абаса | Таквир | Инфитор | Мутоффифийн | Иншиқоқ | Буруж | Ториқ | Аъло | Ғошия | Фажр | Балад | Шамс | Лайл | Зуҳо | Иншироҳ |
  Тийн | Алақ | Қадр | Баййина | Залзала | вал-Одиёт | Қориъа | Такосур | Аср | Ҳумаза | Фил | Қурайш | Моун | Кавсар | Кофирун | Наср | Масад | Ихлос | Фалақ |
  Нос`)

export const VERSES = 6236
const sums = (counts: number[]) => { let at = 1; return counts.map(c => (at += c) - c) }
/** The first verse of each surah, and of each page. */
export const SURAHS = sums(COUNTS)
export const PAGES = [...sums(ON_PAGE), 6222]

const within = (starts: number[], at: number) => {
  let low = 0, high = starts.length - 1
  while (low < high) { const mid = (low + high + 1) >> 1; if (starts[mid]! <= at) low = mid; else high = mid - 1 }
  return low + 1
}
export const surahOf = (at: number) => within(SURAHS, at)
export const partOf = (at: number) => within(PARTS, at)
export const pageOf = (at: number) => within(PAGES, at)
/** The number of a verse inside its surah. */
export const numberOf = (at: number) => at - SURAHS[surahOf(at) - 1]! + 1
export const verseAt = (surah: number, number: number) => SURAHS[surah - 1]! + number - 1
const end = (starts: number[], n: number) => (starts[n] ?? VERSES + 1) - 1
/** First and last verse of a surah, a part or a page, counted from 1. */
export const surahRange = (n: number) => [SURAHS[n - 1]!, end(SURAHS, n)] as const
export const partRange = (n: number) => [PARTS[n - 1]!, end(PARTS, n)] as const
export const pageRange = (n: number) => [PAGES[n - 1]!, end(PAGES, n)] as const
