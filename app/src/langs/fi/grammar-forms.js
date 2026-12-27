// Блок «Как образуется» в темах финской грамматики: таблицы образования форм с примерами.
// Номера — темы курса (data/fi/source/grammar.xlsx): 2 гармония гласных, 3 чередование ступеней, 5 olla и «у меня есть»,
// 6 настоящее время, 7 отрицание, 8 вопрос, 9 множественное число, 10 партитив, 11 генитив, 12 внутренние местные падежи,
// 13 внешние местные падежи, 14 притяжательные суффиксы, 15 имперфект, 16 перфект, 17 императив, 18 кондиционал,
// 19 пассив, 20 эссив и транслатив, 23 степени сравнения, 26 инфинитивы, 27 причастия, 30 абессив, комитатив, инструктив.
// Обозначения: A = a/ä, O = o/ö, U = u/y (по гармонии гласных), V — гласная основы (повторяется).
import { h } from '../ui.js';
import { getLang } from '../i18n.js';

const L = () => (getLang() === 'en' ? 'en' : getLang() === 'fi' ? 'fi' : 'ru');
const T = {
  title: { ru: 'Как образуется', fi: 'Miten muodostetaan', en: 'How it is formed' },
  hint: { ru: 'A = a/ä, O = o/ö, U = u/y по гармонии гласных; V — гласная основы (повторяется: talo → taloon).',
          fi: 'A = a/ä, O = o/ö, U = u/y vokaalisoinnun mukaan; V = vartalon vokaali (toistuu: talo → taloon).',
          en: 'A = a/ä, O = o/ö, U = u/y by vowel harmony; V = the stem vowel (repeated: talo → taloon).' },
  rule: { ru: 'Правило', fi: 'Sääntö', en: 'Rule' },
  example: { ru: 'Пример', fi: 'Esimerkki', en: 'Example' },
};
const tr = (k) => T[k][L()];

// [правило ru, fi, en], пример
const HARMONY = [
  [['задние гласные a, o, u → окончания с a, o, u', 'takavokaalit a, o, u → päätteessä a, o, u', 'back vowels a, o, u → endings with a, o, u'], 'talo-ssa, kirja-sta, Turku-un'],
  [['передние ä, ö, y → окончания с ä, ö, y', 'etuvokaalit ä, ö, y → päätteessä ä, ö, y', 'front vowels ä, ö, y → endings with ä, ö, y'], 'kylä-ssä, pöytä-ä, hyvä-llä'],
  [['только e, i → передний ряд', 'vain e, i → etuvokaalit', 'only e, i → front endings'], 'kieli-ssä, tie-llä, Helsingi-ssä'],
  [['сложное слово — по последней части', 'yhdyssana — viimeisen osan mukaan', 'compound — by its last part'], 'kauppa+keskus → kauppakeskuksessa, olka+pää → olkapäätä'],
];
const GRADATION = [
  [['kk → k, pp → p, tt → t (закрытый слог)', 'kk → k, pp → p, tt → t (suljettu tavu)', 'kk → k, pp → p, tt → t (closed syllable)'], 'pankki → pankissa, kauppa → kaupassa, katto → katolla'],
  [['k → ∅ / v / j, p → v, t → d', 'k → ∅ / v / j, p → v, t → d', 'k → ∅ / v / j, p → v, t → d'], 'jalka → jalan, kylpy → kylvyssä, katu → kadulla'],
  [['nk → ng, mp → mm, lt → ll, nt → nn, rt → rr', 'nk → ng, mp → mm, lt → ll, nt → nn, rt → rr', 'nk → ng, mp → mm, lt → ll, nt → nn, rt → rr'], 'Helsinki → Helsingissä, kampa → kammat, ranta → rannalla'],
  [['обратное чередование (слабая → сильная)', 'käänteinen vaihtelu (heikko → vahva)', 'reverse gradation (weak → strong)'], 'opas → oppaan, rikas → rikkaan, tavata → tapaan'],
  [['глагол: 1 л. ед. ч. — слабая ступень', 'verbi: minä-muoto — heikko aste', 'verb: 1st person sg. — weak grade'], 'ottaa → otan, antaa → annan, lukea → luen'],
];
const OLLA = [
  [['olla: olen, olet, on, olemme, olette, ovat', 'olla: olen, olet, on, olemme, olette, ovat', 'olla: olen, olet, on, olemme, olette, ovat'], 'Minä olen opiskelija. He ovat kotona.'],
  [['«у кого-то есть»: адессив + on', 'omistaminen: adessiivi + on', '“someone has”: adessive + on'], 'Minulla on auto. Hänellä on kaksi lasta.'],
  [['«нет»: адессив + ei ole + партитив', 'kielto: adessiivi + ei ole + partitiivi', '“has not”: adessive + ei ole + partitive'], 'Minulla ei ole autoa.'],
  [['«где-то есть»: место + on + подлежащее', 'eksistentiaalilause: paikka + on + subjekti', '“there is”: place + on + subject'], 'Pöydällä on kirja. Kadulla on autoja.'],
];
const PRES = [
  [['основа (1 л. ед. ч. без -n) + -n, -t, -V, -mme, -tte, -vAt', 'vartalo + -n, -t, -V, -mme, -tte, -vAt', 'stem + -n, -t, -V, -mme, -tte, -vAt'], 'puhun, puhut, puhuu, puhumme, puhutte, puhuvat'],
  [['тип 1 (-Va): гласная основы удлиняется в 3 л.', '1. tyyppi (-Va): hän-muodossa vokaali pitenee', 'type 1 (-Va): the vowel lengthens in the 3rd person'], 'puhua → puhuu, antaa → antaa, lukea → lukee'],
  [['тип 2 (-da): основа без -da', '2. tyyppi (-da): vartalo ilman -da', 'type 2 (-da): stem without -da'], 'syödä → syön, juoda → juon, käydä → käyn'],
  [['тип 3 (-la, -na, -ra, -sta): + e', '3. tyyppi (-la, -na, -ra, -sta): + e', 'type 3 (-la, -na, -ra, -sta): + e'], 'tulla → tulen, mennä → menen, pestä → pesen'],
  [['тип 4 (-ata, -ota, -uta): t → a, сильная ступень', '4. tyyppi (-ata, -ota, -uta): t → a, vahva aste', 'type 4 (-ata, -ota, -uta): t → a, strong grade'], 'haluta → haluan, tavata → tapaan'],
  [['тип 5 (-ita): + tse', '5. tyyppi (-ita): + tse', 'type 5 (-ita): + tse'], 'tarvita → tarvitsen, valita → valitsen'],
  [['тип 6 (-eta): + ne', '6. tyyppi (-eta): + ne', 'type 6 (-eta): + ne'], 'vanheta → vanhenen, paeta → pakenen'],
];
const NEG = [
  [['отрицательный глагол en, et, ei, emme, ette, eivät + основа', 'kieltoverbi en, et, ei, emme, ette, eivät + vartalo', 'negative verb en, et, ei, emme, ette, eivät + stem'], 'en puhu, et tule, ei halua, emme syö'],
  [['основа = 1 л. ед. ч. без -n', 'vartalo = minä-muoto ilman -n', 'stem = 1st person sg. without -n'], 'otan → en ota, tulen → en tule'],
  [['ответ «нет» — тоже этим глаголом', 'kieltävä vastaus samalla verbillä', 'a “no” answer uses the same verb'], 'Tuletko? — En tule. / En.'],
];
const QUESTION = [
  [['вопрос «да/нет»: -ko / -kö к первому слову, глагол вперёд', 'kyllä/ei-kysymys: -ko / -kö ensimmäiseen sanaan', 'yes/no question: -ko / -kö on the first word, verb first'], 'Puhutko suomea? Onko hän kotona?'],
  [['-kö после передних гласных', '-kö etuvokaalien jälkeen', '-kö after front vowels'], 'Tiedätkö? Menettekö?'],
  [['с отрицанием: eikö, etkö', 'kieltolause: eikö, etkö', 'negative: eikö, etkö'], 'Etkö tule? Eikö se ole totta?'],
  [['вопросительные слова', 'kysymyssanat', 'question words'], 'mikä, kuka, missä, mistä, mihin, milloin, miksi, miten'],
];
const PL = [
  [['номинатив мн. ч.: основа + -t', 'monikon nominatiivi: vartalo + -t', 'nominative plural: stem + -t'], 'talo → talot, katu → kadut, huone → huoneet'],
  [['другие падежи: показатель -i- (-j- между гласными)', 'muut sijat: monikon tunnus -i- (vokaalien välissä -j-)', 'other cases: plural marker -i- (-j- between vowels)'], 'taloissa, kaduilla, taloja'],
  [['a/ä перед -i: выпадает или → o', 'a/ä ennen i:tä: katoaa tai → o', 'a/ä before -i: drops or → o'], 'kala → kaloja, koira → koiria, päivä → päiviä'],
  [['e, i: e выпадает, i → e', 'e, i: e katoaa, i → e', 'e, i: e drops, i → e'], 'nimi → nimiä, kahvi → kahveja'],
  [['долгая гласная укорачивается', 'pitkä vokaali lyhenee', 'a long vowel shortens'], 'maa → maissa, puu → puita, tie → teillä'],
];
const PART = [
  [['одна гласная: + -A', 'yksi vokaali: + -A', 'one vowel: + -A'], 'talo → taloa, kirja → kirjaa, kylä → kylää'],
  [['долгая гласная, дифтонг: + -tA', 'pitkä vokaali, diftongi: + -tA', 'long vowel, diphthong: + -tA'], 'maa → maata, tie → tietä, työ → työtä'],
  [['на согласную и -e: + -tA', 'konsonantti ja -e: + -tA', 'consonant and -e: + -tA'], 'kysymys → kysymystä, huone → huonetta, nainen → naista'],
  [['мн. ч.: -iA / -itA / -jA', 'monikko: -iA / -itA / -jA', 'plural: -iA / -itA / -jA'], 'kirjoja, maita, huoneita, kysymyksiä'],
  [['когда: число от 2, вещество, отрицание, процесс', 'käyttö: lukusana 2+, aine, kielto, keskeneräinen teko', 'when: numbers 2+, mass nouns, negation, ongoing action'], 'kaksi kahvia, Juon vettä. Minulla ei ole autoa. Luen kirjaa.'],
];
const GEN = [
  [['ед. ч.: основа (слабая ступень) + -n', 'yksikkö: vartalo (heikko aste) + -n', 'singular: stem (weak grade) + -n'], 'talo → talon, katu → kadun, huone → huoneen'],
  [['чей: генитив перед словом', 'omistaja: genetiivi ennen sanaa', 'owner: genitive before the noun'], 'Matin auto, Suomen pääkaupunki'],
  [['мн. ч.: -jen, -ien, -iden, -ten', 'monikko: -jen, -ien, -iden, -ten', 'plural: -jen, -ien, -iden, -ten'], 'talojen, kylien, maiden, naisten'],
  [['с послелогами', 'postpositioiden kanssa', 'with postpositions'], 'talon edessä, pöydän alla, Matin kanssa'],
];
const INNER = [
  [['инессив (где? внутри): -ssA', 'inessiivi (missä?): -ssA', 'inessive (where? inside): -ssA'], 'talossa, Suomessa, kaupungissa'],
  [['элатив (откуда? изнутри): -stA', 'elatiivi (mistä?): -stA', 'elative (from inside): -stA'], 'talosta, Suomesta, kaupungista'],
  [['иллатив (куда? внутрь): -Vn (повтор гласной)', 'illatiivi (mihin?): -Vn', 'illative (into): -Vn (vowel repeated)'], 'talo → taloon, kirja → kirjaan, Suomi → Suomeen'],
  [['иллатив: долгая гласная -hVn, двусложные на -e — -seen', 'illatiivi: pitkä vokaali -hVn, -e-loppuiset -seen', 'illative: long vowel -hVn, words in -e — -seen'], 'maa → maahan, työ → työhön, huone → huoneeseen'],
  [['внутренние падежи — сильная ступень в иллативе', 'illatiivissa vahva aste', 'strong grade in the illative'], 'katu → katuun, mutta kadulla'],
];
const OUTER = [
  [['адессив (где? на, у): -llA', 'adessiivi (missä?): -llA', 'adessive (on, at): -llA'], 'pöydällä, torilla, minulla (у меня)'],
  [['аблатив (откуда? с, от): -ltA', 'ablatiivi (mistä?): -ltA', 'ablative (off, from): -ltA'], 'pöydältä, torilta, äidiltä (от мамы)'],
  [['аллатив (куда? на, кому): -lle', 'allatiivi (mihin?): -lle', 'allative (onto, to someone): -lle'], 'pöydälle, torille, äidille (маме)'],
  [['средство и время — тоже адессив', 'väline ja aika — adessiivi', 'means and time — adessive too'], 'bussilla (на автобусе), kesällä (летом), viikolla'],
];
const POSS = [
  [['мой: -ni', 'minun: -ni', 'my: -ni'], '(minun) taloni, kirjani'],
  [['твой: -si', 'sinun: -si', 'your: -si'], '(sinun) talosi'],
  [['его/её: -nsA (или удлинение гласной + -n)', 'hänen: -nsA (tai -Vn)', 'his/her: -nsA (or -Vn)'], 'hänen talonsa, talossaan'],
  [['наш, ваш, их: -mme, -nne, -nsA', 'meidän, teidän, heidän: -mme, -nne, -nsA', 'our, your, their: -mme, -nne, -nsA'], 'talomme, talonne, heidän talonsa'],
  [['основа — сильная ступень; -n и -t перед суффиксом выпадают', 'vahva aste; -n ja -t katoavat', 'strong grade; -n and -t drop before the suffix'], 'käsi → käteni, talon → taloni, talot → taloni'],
];
const PAST = [
  [['основа + -i- + -n, -t, —, -mme, -tte, -vAt', 'vartalo + -i- + -n, -t, —, -mme, -tte, -vAt', 'stem + -i- + -n, -t, —, -mme, -tte, -vAt'], 'puhuin, puhuit, puhui, puhuimme, puhuitte, puhuivat'],
  [['e, ä и (часто) a перед -i- выпадают', 'e, ä ja usein a katoavat ennen i:tä', 'e, ä and often a drop before -i-'], 'tulla → tulin, lähteä → lähdin, antaa → annoin'],
  [['долгая гласная укорачивается', 'pitkä vokaali lyhenee', 'a long vowel shortens'], 'saada → sain, syödä → söin, juoda → join'],
  [['тип 4: -si-', '4. tyyppi: -si-', 'type 4: -si-'], 'haluta → halusin, tavata → tapasin'],
  [['tietää, ymmärtää и др.: t → s', 'tietää, ymmärtää ym.: t → s', 'tietää, ymmärtää etc.: t → s'], 'tiesin, ymmärsin'],
];
const PERF = [
  [['olla + причастие -nUt (ед. ч.) / -neet (мн. ч.)', 'olla + -nUt / -neet', 'olla + participle -nUt (sg.) / -neet (pl.)'], 'olen puhunut, olemme puhuneet'],
  [['тип 3: согласная удваивается', '3. tyyppi: konsonantti kahdentuu', 'type 3: the consonant doubles'], 'tulla → tullut, mennä → mennyt, pestä → pessyt'],
  [['типы 4–6: -nnUt', '4.–6. tyyppi: -nnUt', 'types 4–6: -nnUt'], 'haluta → halunnut, tarvita → tarvinnut'],
  [['плюсквамперфект: olin + -nUt', 'pluskvamperfekti: olin + -nUt', 'past perfect: olin + -nUt'], 'olin syönyt, olimme tulleet'],
  [['отрицание: en ole / en ollut + -nUt', 'kielto: en ole / en ollut + -nUt', 'negative: en ole / en ollut + -nUt'], 'en ole käynyt, emme olleet nähneet'],
];
const IMP = [
  [['ты: основа (1 л. ед. ч. без -n)', 'sinä: vartalo', 'you (sg.): stem'], 'puhu! tule! ota!'],
  [['вы: + -kAA (сильная ступень)', 'te: + -kAA', 'you (pl.): + -kAA'], 'puhukaa! tulkaa! ottakaa!'],
  [['запрет: älä + основа', 'kielto: älä + vartalo', 'prohibition: älä + stem'], 'älä puhu! älä mene!'],
  [['запрет для вы: älkää + -kO', 'kielto (te): älkää + -kO', 'prohibition (pl.): älkää + -kO'], 'älkää puhuko! älkää tulko!'],
  [['«давайте!» — пассив', '”mennään!” — passiivi', '“let’s!” — passive'], 'mennään! syödään!'],
];
const COND = [
  [['основа + -isi- + личное окончание', 'vartalo + -isi- + persoonapääte', 'stem + -isi- + personal ending'], 'puhuisin, puhuisit, puhuisi, puhuisimme, puhuisitte, puhuisivat'],
  [['e и i основы выпадают', 'vartalon e ja i katoavat', 'stem-final e and i drop'], 'tulla → tulisin, lukea → lukisin'],
  [['долгая гласная укорачивается', 'pitkä vokaali lyhenee', 'a long vowel shortens'], 'saada → saisin, syödä → söisin'],
  [['вежливая просьба', 'kohtelias pyyntö', 'polite request'], 'Haluaisin kahvia. Voisitko auttaa?'],
  [['прошедшее: olisin + -nUt', 'perfekti: olisin + -nUt', 'past: olisin + -nUt'], 'olisin tullut (я бы пришёл)'],
];
const PASS = [
  [['тип 1: слабая основа (a/ä → e) + -tAAn', '1. tyyppi: heikko vartalo (a/ä → e) + -tAAn', 'type 1: weak stem (a/ä → e) + -tAAn'], 'puhua → puhutaan, antaa → annetaan'],
  [['типы 2–6: инфинитив + -An', '2.–6. tyyppi: perusmuoto + -An', 'types 2–6: infinitive + -An'], 'syödä → syödään, tulla → tullaan, haluta → halutaan'],
  [['прошедшее: -ttiin / -tiin', 'imperfekti: -ttiin / -tiin', 'past: -ttiin / -tiin'], 'puhuttiin, syötiin, tultiin'],
  [['отрицание: ei + основа на -tA', 'kielto: ei + -tA', 'negative: ei + -tA stem'], 'ei puhuta, ei syödä'],
  [['«у нас», «люди делают»', 'yleinen tekijä', '“people do”, “one does”'], 'Suomessa juodaan paljon kahvia.'],
];
const ESSTR = [
  [['эссив (кем? как): -nA', 'essiivi (minä? millaisena?): -nA', 'essive (as what?): -nA'], 'opettajana, lapsena, maanantaina'],
  [['транслатив (кем стать?): -ksi', 'translatiivi (miksi?): -ksi', 'translative (into what?): -ksi'], 'opettajaksi, isoksi, suomeksi'],
  [['основа — как в генитиве; эссив — сильная ступень', 'vartalo kuin genetiivissä; essiivissä vahva aste', 'stem as in the genitive; the essive has the strong grade'], 'katu → katuna, kaduksi'],
  [['«на языке», «стать», «изменить»', '”suomeksi”, ”tulla joksikin”', '“in a language”, “become”'], 'Sano se suomeksi. Hänestä tuli lääkäri. Sää muuttui kylmäksi.'],
];
const COMP = [
  [['сравнительная: основа + -mpi', 'komparatiivi: vartalo + -mpi', 'comparative: stem + -mpi'], 'iso → isompi, kaunis → kauniimpi'],
  [['двусложные на -a/-ä: a → e', 'kaksitavuiset -a/-ä: a → e', 'two-syllable words in -a/-ä: a → e'], 'vanha → vanhempi, halpa → halvempi'],
  [['превосходная: основа + -in', 'superlatiivi: vartalo + -in', 'superlative: stem + -in'], 'iso → isoin, kaunis → kaunein'],
  [['«чем»: kuin или партитив', '”kuin” tai partitiivi', '“than”: kuin or the partitive'], 'Matti on pidempi kuin Juha. Hän on minua vanhempi.'],
  [['неправильные', 'epäsäännölliset', 'irregular'], 'hyvä → parempi → paras, pitkä → pidempi'],
];
const INF = [
  [['1-й инфинитив: словарная форма', '1. infinitiivi: perusmuoto', '1st infinitive: dictionary form'], 'Haluan puhua. On kiva uida.'],
  [['3-й: -mAAn (куда? начать, пойти)', '3. infinitiivi: -mAAn', '3rd: -mAAn (to go and do)'], 'Menen uimaan. Hän alkoi itkeä / oppii puhumaan.'],
  [['-mAssA (где? занят чем)', '-mAssA', '-mAssA (being at doing)'], 'Olen kaupassa ostamassa leipää.'],
  [['-mAstA (откуда? только что)', '-mAstA', '-mAstA (coming from doing)'], 'Tulen uimasta.'],
  [['-mAttA (не делая)', '-mAttA', '-mAttA (without doing)'], 'Hän lähti sanomatta mitään.'],
];
const PTC = [
  [['действ. наст.: -vA (делающий)', 'aktiivin 1. partisiippi: -vA', 'active present: -vA (doing)'], 'puhuva lapsi, tuleva viikko'],
  [['действ. прош.: -nUt (сделавший)', 'aktiivin 2. partisiippi: -nUt', 'active past: -nUt (having done)'], 'väsynyt mies, kuollut kieli'],
  [['страд. наст.: -tAvA (делаемый, который надо)', 'passiivin 1. partisiippi: -tAvA', 'passive present: -tAvA (to be done)'], 'luettava kirja, syötävä'],
  [['страд. прош.: -ttU (сделанный)', 'passiivin 2. partisiippi: -ttU', 'passive past: -ttU (done)'], 'suljettu ovi, tehty työ'],
];
const ABE = [
  [['абессив (без): -ttA', 'abessiivi: -ttA', 'abessive (without): -ttA'], 'rahatta, syyttä (без вины); обычно: ilman rahaa'],
  [['комитатив (вместе с): -ine + притяж. суффикс', 'komitatiivi: -ine + omistusliite', 'comitative (together with): -ine + possessive'], 'Hän tuli lapsineen. Обычно: lasten kanssa'],
  [['инструктив (способ): -n (мн. ч.)', 'instruktiivi: -n', 'instructive (manner): -n'], 'jalan (пешком), käsin (вручную), omin silmin'],
];
const TOPICS = { 2: HARMONY, 3: GRADATION, 5: OLLA, 6: PRES, 7: NEG, 8: QUESTION, 9: PL, 10: PART, 11: GEN, 12: INNER,
  13: OUTER, 14: POSS, 15: PAST, 16: PERF, 17: IMP, 18: COND, 19: PASS, 20: ESSTR, 23: COMP, 26: INF, 27: PTC, 30: ABE };

export function grammarFormsBlock(unit) {
  if (!unit || unit.course_id !== 'grammar') return null;
  const spec = TOPICS[unit.n];
  if (!spec) return null;
  const i = { ru: 0, fi: 1, en: 2 }[L()];
  return h('div', {},
    h('h2', {}, tr('title')),
    h('p', { class: 'small muted' }, tr('hint')),
    h('div', { class: 'gf-card' },
      h('table', { class: 'gf-table' },
        h('thead', {}, h('tr', {}, h('th', {}, tr('rule')), h('th', {}, tr('example')))),
        h('tbody', {}, spec.map(([rule, ex]) => h('tr', {}, h('td', {}, rule[i]), h('td', {}, h('div', { class: 'gf-result' }, ex))))))));
}
