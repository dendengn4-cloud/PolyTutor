#!/usr/bin/env python3
"""Курсы «Грамматика», «История», «Обществознание», «Культура»: xlsx → SQL (повторный запуск безопасен, прогресс сохраняется).
Грузинская версия: колонки «… (ქართული)», разделы — грузинские; внутренние поля *_uz = грузинский текст.
У всех курсов, включая грамматику, отдельные колонки «Тема (русский)», «თემა (ქართული)», «Topic (English)».
Уровень темы (A1–B2) — из колонки «Уровень»; если её нет — DEFAULT_CEFR.

Запуск:  python3 scripts/langs/ka/build_courses.py data/ka/source data/ka/build/courses.sql
Файлы:   data/ka/source/grammar.xlsx, history.xlsx, civics.xlsx, culture.xlsx (имена — как ниже в SOURCES).

Что делает:
  • темы (кратко / подробно на RU-KA-EN, источник), 5 заданий на тему (без ответов → «открытые»);
  • разделы, периоды истории, хронология, справочник контактов, базовая лексика грамматики;
  • к темам грамматики — шаблоны поиска примеров в словаре (GRAMMAR_PATTERNS), их можно менять.
"""
import json
import re
import sys
from pathlib import Path

import openpyxl

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_vocab import key_uz  # noqa: E402  ключ грузинского слова — как в словаре

SOURCES = {'grammar': 'grammar.xlsx', 'history': 'history.xlsx', 'civics': 'civics.xlsx', 'culture': 'culture.xlsx'}

# Разделы: название RU (как в xlsx) → (грузинское, английское)
SECTION_TR = {
    'Фонетика': ('ფონეტიკა', 'Phonetics'),
    'Морфология: имя': ('მორფოლოგია: სახელი', 'Morphology: nominals'),
    'Морфология: местоимения': ('მორფოლოგია: ნაცვალსახელი', 'Morphology: pronouns'),
    'Морфология: глагол': ('მორფოლოგია: ზმნა', 'Morphology: the verb'),
    'Синтаксис': ('სინტაქსი', 'Syntax'),
    'Живой язык': ('ცოცხალი ენა', 'Living language'),
    'История': ('ისტორია', 'History'),
    'Государство и право': ('სახელმწიფო და სამართალი', 'State and law'),
    'Право в повседневной жизни': ('სამართალი ყოველდღიურ ცხოვრებაში', 'Law in everyday life'),
    'Для иностранцев в Грузии': ('უცხოელებისთვის საქართველოში', 'For foreigners in Georgia'),
    'Обществознание': ('საზოგადოებათმცოდნეობა', 'Social studies'),
    'Повседневная жизнь': ('ყოველდღიური ცხოვრება', 'Everyday life'),
    'Праздники': ('დღესასწაულები', 'Holidays'),
    'Семья и обряды': ('ოჯახი და წეს-ჩვეულებები', 'Family and rites'),
    'Искусство и наследие': ('ხელოვნება და მემკვიდრეობა', 'Art and heritage'),
    'Знакомство и общение': ('გაცნობა და ურთიერთობა', 'Meeting people'),
    'Город и транспорт': ('ქალაქი და ტრანსპორტი', 'City and transport'),
    'Покупки и еда': ('საყიდლები და საჭმელი', 'Shopping and food'),
    'Быт и услуги': ('ყოფა და მომსახურება', 'Everyday life and services'),
    'Работа и учёба': ('სამუშაო და სწავლა', 'Work and study'),
    'Здоровье': ('ჯანმრთელობა', 'Health'),
    'Праздники и гости': ('დღესასწაულები და სტუმრები', 'Holidays and guests'),
}
SECTION_ORDER = {
    'dialogs': ['Знакомство и общение', 'Город и транспорт', 'Покупки и еда', 'Быт и услуги', 'Работа и учёба',
                'Здоровье', 'Праздники и гости'],
    'grammar': ['Фонетика', 'Морфология: имя', 'Морфология: местоимения', 'Морфология: глагол', 'Синтаксис', 'Живой язык'],
    'civics': ['Государство и право', 'Право в повседневной жизни', 'Для иностранцев в Грузии', 'Обществознание'],
    'culture': ['Повседневная жизнь', 'Праздники', 'Семья и обряды', 'Искусство и наследие'],
}

# Уровень темы, если в xlsx нет колонки «Уровень».
DEFAULT_CEFR = {'grammar': 'A1', 'culture': 'A2', 'history': 'B1', 'civics': 'B1'}
CEFR_OK = {'A1', 'A2', 'B1', 'B2'}

# Грузинские термины темы: слова в скобках в русском тексте — «супра (სუფრა)», «(ქვევრი)».
# Те, что есть в словаре, после прочтения темы попадают в ближайшую очередь заучивания.
TERM_RE = re.compile(r'\(([^()]{2,80})\)')
CYR = re.compile(r'[А-Яа-яЁё]')
FI = re.compile(r'[ა-ჰ]')


def unit_terms(*texts):
    out = set()
    for text in texts:
        for m in TERM_RE.finditer(text or ''):
            for part in re.split(r'[,;/]| или | и ', m.group(1)):
                part = part.strip(' «»"\'.')
                if not part or CYR.search(part) or not FI.search(part) or re.search(r'\d', part) or len(part) > 40:
                    continue
                k = key_uz(part)
                if k and len(k) >= 2:
                    out.add(k)
    return sorted(out)


# Шаблоны поиска примеров в словаре (регулярные выражения PostgreSQL, без учёта регистра).
# Границы слова — явно через «не грузинская буква» (B … E), чтобы не зависеть от локали базы.
_L = 'ა-ჰ'
_B = f'(^|[^{_L}])'
_E = f'([^{_L}]|$)'
W = '[' + _L + ']'
_C = '[ბგდვზთკლმნპჟრსტფქღყშჩცძწჭხჯჰ]'  # согласные
_V_END = r'([.!?,;…]|$)'  # глагол обычно в конце предложения или перед знаком
_ERG = '(' + W + '+' + _C + 'მა|' + W + '{2,}[აეოუ]მ)' + _E  # эргатив: согласная основа + -მა, гласная + -მ
GRAMMAR_PATTERNS = {
    1: r'(ღ|ყ|ჭ|წ|ძ|ჯ|ჰ|ჟ|ხ|ქ)',
    2: _B + W + r'*(კ|პ|ტ|წ|ჭ|ყ)' + W + '*' + _E,
    3: r'(მწვ|ბრწყ|გვფრ|მთვ|ცხვ|ფრთ|მკვ|თვლ|წვრ|ღვთ|ტკბ|ბრძ|მტკ|მგზ|მსხ|ჩხრ|ქვრ|ზღვ)',
    4: _B + W + r'{2,}ი' + _E,
    5: W + r'{2,}ებ(ი|მა|ს|ის|ით|ად|ში|ზე|თან|დან|თვის)' + _E,
    6: _ERG + '|' + _B + r'(მან|მათ|ვის|რას) ' + W + r'{3,}' + _E,
    7: W + r'{3,}(ის|ით|ად)' + _E,
    8: W + r'{2,}(ში|ზე|თან|დან|თვის|ისკენ|კენ|მდე|ივით|ებრ|გან)' + _E,
    9: _B + r'(უფრო|ყველაზე|ვიდრე|საუკეთესო|უკეთესი|უარესი|უმცროსი|უფროსი|უდიდესი)' + _E + '|' + _B + r'უ' + W + r'{2,}(ეს|ესი)' + _E,
    10: _B + (r'(ერთი|ორი|სამი|ოთხი|ხუთი|ექვსი|შვიდი|რვა|ცხრა|ათი|თერთმეტი|თორმეტი|ოცი|ოცდა' + W + r'*|ორმოც' + W + r'*|სამოც' + W
              + r'*|ოთხმოც' + W + r'*|ასი|ათასი|მილიონი|პირველი|მეორე|მესამე|მეოთხე|მეხუთე)') + _E,
    11: _B + r'(მე|შენ|ჩვენ|თქვენ|ისინი|ჩემი|შენი|მისი|ჩვენი|თქვენი|მათი|ჩემს|შენს|მის|ჩვენს|თქვენს|მათ|თავისი|საკუთარი)' + _E,
    12: _B + (r'(ეს|ეგ|ის|ესენი|ეგენი|ისინი|ამ|იმ|ეგ|რა|ვინ|სად|საიდან|სადაც|როდის|რატომ|როგორ|რამდენი|რომელი|არავინ|არაფერი|არსად|'
              r'არასდროს|ვერავინ|ვერაფერი|ყველა|ყველაფერი|ზოგი|რაღაც|ვიღაც|სადღაც)') + _E,
    13: _B + r'ვ' + W + r'{3,}' + _E + '|' + _B + r'(გა|და|მო|შე|ჩა|წა|გადა|ა)' + W + r'{2,}(ება|ობა|ვლა|რვა|სვლა)' + _E,
    14: (_B + r'(ვაკეთებ|აკეთებს|ვწერ|წერს|ვკითხულობ|კითხულობს|ვსწავლობ|სწავლობს|ვცხოვრობ|ცხოვრობს|ვმუშაობ|მუშაობს|ვლაპარაკობ|'
         r'ლაპარაკობს|მივდივარ|მიდის|ვჭამ|ჭამს|ვსვამ|სვამს|ვხედავ|ხედავს|ვიცი|იცის|ვთამაშობ|თამაშობს|ვყიდულობ|ყიდულობს)' + _E
         + '|' + W + r'{3,}(ობს|ობენ|ებს|ებენ|ავს|ავენ|ობთ|ებთ)' + _V_END),
    15: _B + r'(ვარ|ხარ|არის|ვართ|ხართ|არიან|მაქვს|გაქვს|აქვს|გვაქვს|გაქვთ|აქვთ|მყავს|გყავს|ჰყავს|გვყავს|გყავთ|ჰყავთ|იყო|იყვნენ)' + _E,
    16: _B + r'(არ|ვერ|ნუ|არა|ვერა|არც|ვერც) ' + W,
    17: (_B + r'(იქნება|იქნებიან|ვიქნები|წავალ|წავა|წავლენ|მოვალ|მოვა|მოვლენ|ვნახავ|ნახავს|დავწერ|დაწერს|გავაკეთებ|გააკეთებს|'
         r'დავლევ|დალევს|შევჭამ|შეჭამს|ვიყიდი|იყიდის|ვისწავლი|ისწავლის|დავრეკავ|დარეკავს)' + _E
         + '|' + _B + r'(გა|და|მო|შე|ჩა|წა|გადა)' + W + r'{2,}(ებს|ებენ|ავს|ავენ|ებთ)' + _V_END),
    18: _B + r'(შემო|გამო|ჩამო|ამო|გადმო|წამო|მო|მი|შე|გა|ჩა|ა|გადა|წა)(დის|დიან|ვიდა|ვიდნენ|ვალ|ვა|ვლენ|დიოდა|ფრინდა|რბის|რბინა|ყავს|იტანს|აქვს)' + _E,
    19: '(' + W + '+' + _C + 'მა|' + W + r'{2,}[აეოუ]მ) ' + W + r'*(ა|ო|ეს|ეთ)' + _E + '|' + _B + r'(ვნახე|ნახა|დავწერე|დაწერა|გავაკეთე|გააკეთა|ვთქვი|თქვა|ვიყიდე|იყიდა|მივედი|მივიდა|წავედი|წავიდა)' + _E,
    20: (_B + r'(მოდი|მოდით|წადი|წადით|დაჯექი|დაჯექით|მომეცი|მომეცით|მოიტანე|დაწერე|წაიკითხე|გააკეთე|დალიე|ჭამე|მითხარი|მითხარით|'
         r'მოიცადე|მოიცადეთ|გაიმეორე|მომისმინე|დამირეკე|შემოდი|შემობრძანდით|დაიცადე|მიირთვით)' + _E
         + '|' + _B + r'(და|გა|მო|შე|წა|ჩა|გადა|მი)' + W + r'{2,}(ე|ეთ)!'),
    21: _B + r'(უნდა|შეიძლება|შემიძლია|შეგიძლია|შეუძლია|შეგვიძლია|შეგიძლიათ|მინდა|გინდა|უნდა|გვინდა|გინდათ|ალბათ|იქნებ|ნეტავ|თუ|რომ) ' + W,
    22: (_B + r'(მინახავს|გინახავს|უნახავს|დამიწერია|დაუწერია|გამიკეთებია|გაუკეთებია|წამიკითხავს|წაუკითხავს|მითქვამს|უთქვამს|'
         r'ყოფილა|ყოფილან|ვყოფილვარ|ყოფილხარ|მოსულა|წასულა|მისულა|დავიწყებია|უცხოვრია|უმუშავია|უსწავლია)' + _E
         + '|' + _B + r'(გა|და|მო|შე|წა|ჩა|გადა)(მი|გი|უ|გვი)' + W + r'{3,}(ია|ავს)' + _E),
    23: (_B + r'(მიყვარს|გიყვარს|უყვარს|გვიყვარს|გიყვართ|უყვართ|მიყვარდა|მომწონს|მოგწონს|მოსწონს|მოგვწონს|მომეწონა|მძულს|მეშინია|'
         r'გეშინია|ეშინია|მშია|გშია|შია|მწყურია|გწყურია|მცივა|გცივა|მცხელა|მახსოვს|გახსოვს|ახსოვს|მესმის|გესმის|ესმის|მძინავს|მტკივა|'
         r'გტკივა|სტკივა|მიხარია|გიხარია|უხარია|მრცხვენია|მეზარება)' + _E),
    24: _B + r'(მი|მო|შე|შემო|გა|გამო|ჩა|ჩამო|ა|ამო|გადა|გადმო|წა|წამო)(ვდივარ|დიხარ|დის|ვდივართ|დიხართ|დიან|ვედი|ხვედი|ვიდა|ვედით|ვიდნენ|ვალ|ხვალ|ვა|ვალთ|ვლენ|ფრინავს|ფრინდა|რბის|რბინა|ცურავს)' + _E,
    25: _B + r'(გა|და|მო|შე|წა|ჩა|გადა|ა)?(მი|გი|უ|გვი|ვი|ი)(ყიდ|კეთ|წერ|შენ|ხატ|ტან|გზავნ|კერ|მზად|თბ|ხარშ|რეცხ|ჭრ)' + W + '*' + _E,
    26: W + r'{2,}(ინებს|ინებენ|ინა|ინეს|ევინა|ევინებს|ებინა|ებინებს)' + _V_END + '|' + _B + r'(?!შეიძლება)(ი|და|გა|შე|მო|ა)' + W + r'{2,}(ება|ებიან|ებოდა|ებოდნენ|ებული|ებულია)' + _E,
    27: r'\?' + '|' + _B + r'(ხომ|განა|ნუთუ|თუ არა)' + _E,
    28: _B + r'(?!თუ შეიძლება)(რომ|როცა|როდესაც|თუ|რადგან|რადგანაც|მაგრამ|სანამ|რომელიც|რომელსაც|როგორც|თუმცა|ამიტომ|რათა|ვიდრე)' + _E,
    29: _B + r'(თქო|მეთქი|თქვა|ამბობს|ამბობენ|მითხრა|გითხრა|უთხრა|მკითხა|ჰკითხა|თქვეს|მითხრეს)',
    30: _B + r'(გმადლობთ|მადლობა|გთხოვთ|ბოდიში|უკაცრავად|ბატონო|ქალბატონო|ბატონი|ქალბატონი|გამარჯობა|ნახვამდის|ინებეთ|მობრძანდით|დილა მშვიდობისა|ღამე მშვიდობისა)' + _E,
    31: _B + r'(ჰო|ხო|აუ|ვაიმე|ბიჭო|ძმაო|რავი|მოკლედ|ძაან|ეხლა|კაი|აბა|ჰა|გენაცვალე|შენი ჭირიმე|ვა|უი|ნუ რა|რა ვიცი)' + _E,
    32: _B + r'(გაუმარჯოს|გაგიმარჯოს|გაგვიმარჯოს|სადღეგრძელო|სადღეგრძელოს|ალავერდი|თამადა|თამადამ|სუფრა|სუფრაზე|ბოლომდე|მრავალჟამიერ|დალიოს|ვსვამ|ღვინო|ღვინის|ჭიქა)' + _E,
    33: _B + r'(მეგრული|მეგრულად|სვანური|სვანურად|ლაზური|კილო|კილოზე|დიალექტი|გურული|კახური|იმერული|რაჭული|აჭარული|ხევსურული|ფშაური|ქართველური|თუშური)' + _E,
}


def unit_cefr(course, r):
    v = clean(r.get('Уровень')) or DEFAULT_CEFR[course]
    if v not in CEFR_OK:
        raise SystemExit(f'{course} {r.get("№")}: уровень «{v}»')
    return v


def clean(v):
    if v is None:
        return None
    s = str(v).strip()
    if not s or s in ('—', '-'):
        return None
    return s


def uz_apostrophes(s, uz=False):
    """В узбекской версии здесь приводились апострофы oʻ gʻ ʼ. Для грузинского текста — только NFC и пробелы."""
    if s is None:
        return None
    import unicodedata
    return re.sub(r'[ \t]+', ' ', unicodedata.normalize('NFC', s))


def num(v):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return None


def q(v):
    """SQL-литерал."""
    if v is None:
        return 'null'
    if isinstance(v, int):
        return str(v)
    s = str(v)
    assert '$q$' not in s
    return f'$q${s}$q$'


def main_rows(path):
    ws = openpyxl.load_workbook(path, data_only=True).worksheets[0]
    rows = list(ws.iter_rows(values_only=True))
    header = [clean(h) for h in rows[3]]
    out = []
    for r in rows[4:]:
        if num(r[0]) is None:
            continue
        out.append(dict(zip(header, r)))
    return header, out


def col(row, *names):
    for n in names:
        if n in row:
            return clean(row[n])
    raise KeyError(names)


def build(src: Path):
    sql = ['-- Сгенерировано scripts/build_courses.py — не править вручную.', 'begin;']
    stats = {}

    for course, fname in SOURCES.items():
        header, rows = main_rows(src / fname)
        stats[course] = {'units': len(rows), 'tasks': 0}
        # разделы
        if course in SECTION_ORDER:
            for i, title in enumerate(SECTION_ORDER[course], 1):
                uz, en = SECTION_TR[title]
                sql.append(
                    f"insert into public.course_sections (course_id, title_ru, title_uz, title_en, sort_order) "
                    f"values ({q(course)}, {q(title)}, {q(uz)}, {q(en)}, {i}) "
                    f"on conflict (course_id, title_ru) do update set title_uz = excluded.title_uz, title_en = excluded.title_en, sort_order = excluded.sort_order;")
            known = set(SECTION_ORDER[course])
            for r in rows:
                sec = col(r, 'Раздел')
                if sec not in known:
                    raise SystemExit(f'{course}: неизвестный раздел «{sec}» — добавьте в SECTION_ORDER и SECTION_TR')

        for r in rows:
            n = num(r['№'])
            title_ru = col(r, 'Тема (русский)')
            title_uz = col(r, 'თემა (ქართული)')
            title_en = col(r, 'Topic (English)')
            ex = ('Экспресс-объяснение (русский)', 'მოკლე ახსნა (ქართული)', 'Express explanation (English)')
            de = ('Подробное объяснение (русский)', 'დაწვრილებითი ახსნა (ქართული)', 'Detailed explanation (English)')
            tasks = [(f'Задание {k} (русский)', f'დავალება {k} (ქართული)', f'Task {k} (English)') for k in range(1, 6)]
            period = (col(r, 'Период'), None, None) if course == 'history' else (None, None, None)

            section = col(r, 'Раздел') if 'Раздел' in r else None
            section_sql = (f"(select id from public.course_sections where course_id = {q(course)} and title_ru = {q(section)})"
                           if section else 'null')
            vals = {
                'title_ru': uz_apostrophes(title_ru), 'title_uz': uz_apostrophes(title_uz, True), 'title_en': uz_apostrophes(title_en),
                'express_ru': uz_apostrophes(clean(r[ex[0]])), 'express_uz': uz_apostrophes(clean(r[ex[1]]), True),
                'express_en': uz_apostrophes(clean(r[ex[2]])),
                'detailed_ru': uz_apostrophes(clean(r[de[0]])), 'detailed_uz': uz_apostrophes(clean(r[de[1]]), True),
                'detailed_en': uz_apostrophes(clean(r[de[2]])),
                'source': clean(r.get('Источник / материал')),
                'period': period[0],
                'example_pattern': GRAMMAR_PATTERNS.get(n) if course == 'grammar' else None,
                'cefr': unit_cefr(course, r),
            }
            cols = ', '.join(vals)
            sql.append(
                f"insert into public.course_units (course_id, source_no, section_id, sort_order, {cols}) values "
                f"({q(course)}, {n}, {section_sql}, {n}, {', '.join(q(v) for v in vals.values())}) "
                f"on conflict (course_id, source_no) do update set section_id = excluded.section_id, sort_order = excluded.sort_order, "
                + ', '.join(f'{k} = excluded.{k}' for k in vals) + ';')
            unit_sql = f"(select id from public.course_units where course_id = {q(course)} and source_no = {n})"
            sql.append(f"delete from public.unit_terms where unit_id = {unit_sql};")
            for k in unit_terms(vals['express_ru'], vals['detailed_ru']):
                sql.append(f"insert into public.unit_terms (unit_id, term_key) values ({unit_sql}, {q(k)}) on conflict do nothing;")
            for k, (ru, uz, en) in enumerate(tasks, 1):
                pr, pu, pe = clean(r.get(ru)), clean(r.get(uz)), clean(r.get(en))
                if not pr:
                    continue
                stats[course]['tasks'] += 1
                sql.append(
                    f"insert into public.unit_tasks (unit_id, n, kind, prompt_ru, prompt_uz, prompt_en, origin, status) values "
                    f"({unit_sql}, {k}, 'open', {q(uz_apostrophes(pr))}, {q(uz_apostrophes(pu, True))}, {q(uz_apostrophes(pe))}, 'source', 'approved') "
                    f"on conflict (unit_id, n) do update set prompt_ru = excluded.prompt_ru, prompt_uz = excluded.prompt_uz, prompt_en = excluded.prompt_en "
                    f"where public.unit_tasks.origin = 'source';")
            # лишние темы, удалённые из файла, остаются в базе — удаляйте вручную, чтобы не потерять прогресс

    # ---- хронология истории
    wb = openpyxl.load_workbook(src / SOURCES['history'], data_only=True)
    ws = wb['Хронология (сводная таблица)']
    n_tl = 0
    for r in list(ws.iter_rows(values_only=True))[1:]:
        k = num(r[0])
        if k is None:
            continue
        n_tl += 1
        sql.append(
            f"insert into public.timeline_events (course_id, date_label, text_ru, text_uz, text_en, sort_order) values "
            f"('history', {q(clean(r[1]))}, {q(uz_apostrophes(clean(r[2])))}, {q(uz_apostrophes(clean(r[3]), True))}, {q(uz_apostrophes(clean(r[4])))}, {k}) "
            f"on conflict (course_id, sort_order) do update set date_label = excluded.date_label, text_ru = excluded.text_ru, "
            f"text_uz = excluded.text_uz, text_en = excluded.text_en;")
    stats['history']['timeline'] = n_tl

    # ---- справочник контактов (обществознание)
    ws = openpyxl.load_workbook(src / SOURCES['civics'], data_only=True)['Справочник контактов']
    n_c = 0
    for r in list(ws.iter_rows(values_only=True))[1:]:
        k = num(r[0])
        if k is None:
            continue
        n_c += 1
        sql.append(
            f"insert into public.reference_items (course_id, kind, title_ru, title_uz, title_en, value, sort_order) values "
            f"('civics', 'contact', {q(clean(r[1]))}, {q(uz_apostrophes(clean(r[2]), True))}, {q(clean(r[3]))}, {q(clean(r[4]))}, {k}) "
            f"on conflict (course_id, kind, sort_order) do update set title_ru = excluded.title_ru, title_uz = excluded.title_uz, "
            f"title_en = excluded.title_en, value = excluded.value;")
    stats['civics']['contacts'] = n_c

    # ---- базовая лексика (грамматика)
    ws = openpyxl.load_workbook(src / SOURCES['grammar'], data_only=True)['Базовая лексика (уроки 1–6)']
    n_v = 0
    for r in list(ws.iter_rows(values_only=True))[1:]:
        k = num(r[0])
        if k is None:
            continue
        n_v += 1
        extra = {'transcription': clean(r[2]), 'example': uz_apostrophes(clean(r[5]))}
        sql.append(
            f"insert into public.reference_items (course_id, kind, title_ru, title_uz, title_en, value, extra, sort_order) values "
            f"('grammar', 'vocab', {q(clean(r[3]))}, {q(uz_apostrophes(clean(r[1]), True))}, {q(clean(r[4]))}, {q(uz_apostrophes(clean(r[1]), True))}, "
            f"{q(json.dumps(extra, ensure_ascii=False))}::jsonb, {k}) "
            f"on conflict (course_id, kind, sort_order) do update set title_ru = excluded.title_ru, title_uz = excluded.title_uz, "
            f"title_en = excluded.title_en, value = excluded.value, extra = excluded.extra;")
    stats['grammar']['vocab'] = n_v

    # ---- вопросы для тестов по темам (черновики; публикует администратор в приложении)
    qpath = src.parent / 'quiz' / 'questions.json'
    n_q = 0
    if qpath.exists():
        for qq in json.loads(qpath.read_text(encoding='utf-8')):
            n_q += 1
            unit_sql = f"(select id from public.course_units where course_id = {q(qq['course'])} and source_no = {int(qq['n'])})"
            options = json.dumps({'ru': qq['options_ru'], 'uz': qq['options_uz'], 'en': qq['options_en']}, ensure_ascii=False)
            sql.append(
                f"insert into public.unit_tasks (unit_id, n, kind, prompt_ru, prompt_uz, prompt_en, options, answer, source_quote, origin, status) values "
                f"({unit_sql}, {100 + int(qq['k'])}, 'choice', {q(qq['q_ru'])}, {q(qq['q_uz'])}, {q(qq['q_en'])}, {q(options)}::jsonb, '0'::jsonb, "
                f"{q(qq['quote_ru'])}, 'generated', 'draft') "
                # изменился текст вопроса — снова на проверку; не изменился — статус сохраняется
                f"on conflict (unit_id, n) do update set "
                f"status = case when public.unit_tasks.prompt_ru is distinct from excluded.prompt_ru "
                f"or public.unit_tasks.options is distinct from excluded.options then 'draft' else public.unit_tasks.status end, "
                f"prompt_ru = excluded.prompt_ru, prompt_uz = excluded.prompt_uz, prompt_en = excluded.prompt_en, "
                f"options = excluded.options, answer = excluded.answer, source_quote = excluded.source_quote, kind = excluded.kind;")
    stats['quiz'] = {'questions': n_q}

    # ---- диалоги (data/source/dialogs.json)
    dpath = src / 'dialogs.json'
    if dpath.exists():
        dialogs = json.loads(dpath.read_text(encoding='utf-8'))
        stats['dialogs'] = {'units': len(dialogs), 'lines': 0}
        for i, title in enumerate(SECTION_ORDER['dialogs'], 1):
            uz, en = SECTION_TR[title]
            sql.append(
                f"insert into public.course_sections (course_id, title_ru, title_uz, title_en, sort_order) "
                f"values ('dialogs', {q(title)}, {q(uz)}, {q(en)}, {i}) "
                f"on conflict (course_id, title_ru) do update set title_uz = excluded.title_uz, title_en = excluded.title_en, sort_order = excluded.sort_order;")
        for d in dialogs:
            n = int(d['n'])
            if d['section'] not in SECTION_ORDER['dialogs']:
                raise SystemExit(f"dialogs.json: неизвестный раздел «{d['section']}»")
            stats['dialogs']['lines'] += len(d['lines'])
            extra = {'speakers': d['speakers'], 'lines': [{k: uz_apostrophes(v, True) if k == 'uz' else v for k, v in ln.items()} for ln in d['lines']],
                     'vocab': [uz_apostrophes(v, True) for v in d.get('vocab', [])]}
            vals = {
                'title_ru': d['title_ru'], 'title_uz': uz_apostrophes(d['title_uz'], True), 'title_en': d['title_en'],
                'express_ru': d['intro_ru'], 'express_uz': uz_apostrophes(d['intro_uz'], True), 'express_en': d['intro_en'],
                'detailed_ru': d.get('note_ru'), 'detailed_uz': uz_apostrophes(d.get('note_uz'), True), 'detailed_en': d.get('note_en'),
                'cefr': d['cefr'], 'extra': json.dumps(extra, ensure_ascii=False),
            }
            section_sql = f"(select id from public.course_sections where course_id = 'dialogs' and title_ru = {q(d['section'])})"
            sql.append(
                f"insert into public.course_units (course_id, source_no, section_id, sort_order, {', '.join(vals)}) values "
                f"('dialogs', {n}, {section_sql}, {n}, {', '.join(q(v) for v in vals.values())}) "
                f"on conflict (course_id, source_no) do update set section_id = excluded.section_id, sort_order = excluded.sort_order, "
                + ', '.join(f'{k} = excluded.{k}' for k in vals) + ';')
            unit_sql = f"(select id from public.course_units where course_id = 'dialogs' and source_no = {n})"
            sql.append(f"delete from public.unit_terms where unit_id = {unit_sql};")
            for v in d.get('vocab', []):
                k = key_uz(v)
                if k:
                    sql.append(f"insert into public.unit_terms (unit_id, term_key) values ({unit_sql}, {q(k)}) on conflict do nothing;")

    sql.append('select public.refresh_unit_words();')
    sql.append('commit;')
    return '\n'.join(sql) + '\n', stats


if __name__ == '__main__':
    src = Path(sys.argv[1] if len(sys.argv) > 1 else 'data/source')
    out = Path(sys.argv[2] if len(sys.argv) > 2 else 'data/build/courses.sql')
    out.parent.mkdir(parents=True, exist_ok=True)
    text, stats = build(src)
    out.write_text(text, encoding='utf-8')
    for c, s in stats.items():
        print(c, ', '.join(f'{k}: {v}' for k, v in s.items()))
    print(f'→ {out} ({len(text) // 1024} КБ)')
