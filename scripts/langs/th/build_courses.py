#!/usr/bin/env python3
"""Курсы «Грамматика», «История», «Обществознание», «Культура»: xlsx → SQL (повторный запуск безопасен, прогресс сохраняется).
Тайская версия: колонки «… (ภาษาไทย)», разделы — тайские; внутренние поля *_uz = тайский текст.
У всех курсов, включая грамматику, отдельные колонки «Тема (русский)», «หัวข้อ (ภาษาไทย)», «Topic (English)».
Уровень темы (A1–B2) — из колонки «Уровень»; если её нет — DEFAULT_CEFR.

Запуск:  python3 scripts/langs/th/build_courses.py data/th/source data/th/build/courses.sql
Файлы:   data/th/source/grammar.xlsx, history.xlsx, civics.xlsx, culture.xlsx (имена — как ниже в SOURCES).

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
from build_vocab import key_uz  # noqa: E402  ключ тайского слова — как в словаре

SOURCES = {'grammar': 'grammar.xlsx', 'history': 'history.xlsx', 'civics': 'civics.xlsx', 'culture': 'culture.xlsx'}

# Разделы: название RU (как в xlsx) → (казахское, английское)
SECTION_TR = {
    'Письмо и тоны': ('อักษรและวรรณยุกต์', 'Script and tones'),
    'Слово и предложение': ('คำและประโยค', 'Words and sentences'),
    'Имя, число и счёт': ('คำนาม ตัวเลข และลักษณนาม', 'Nouns, numbers and counting'),
    'Глагол': ('คำกริยา', 'The verb'),
    'Сложное предложение': ('ประโยคซับซ้อน', 'Complex sentences'),
    'Живой язык': ('ภาษาที่ใช้จริง', 'Living language'),
    'История': ('ประวัติศาสตร์', 'History'),
    'Государство и право': ('รัฐและกฎหมาย', 'State and law'),
    'Право в повседневной жизни': ('กฎหมายในชีวิตประจำวัน', 'Law in everyday life'),
    'Для иностранцев в Таиланде': ('สำหรับชาวต่างชาติในประเทศไทย', 'For foreigners in Thailand'),
    'Обществознание': ('สังคมศึกษา', 'Social studies'),
    'Повседневная жизнь': ('ชีวิตประจำวัน', 'Everyday life'),
    'Праздники': ('เทศกาลและวันสำคัญ', 'Festivals and holidays'),
    'Религия и обряды': ('ศาสนาและพิธีกรรม', 'Religion and rites'),
    'Искусство и наследие': ('ศิลปะและมรดก', 'Art and heritage'),
    'Знакомство и общение': ('การทำความรู้จักและการสนทนา', 'Meeting people'),
    'Город и транспорт': ('เมืองและการเดินทาง', 'City and transport'),
    'Покупки и еда': ('การซื้อของและอาหาร', 'Shopping and food'),
    'Быт и услуги': ('ชีวิตประจำวันและบริการ', 'Everyday life and services'),
    'Работа и учёба': ('การทำงานและการเรียน', 'Work and study'),
    'Здоровье': ('สุขภาพ', 'Health'),
    'Праздники и гости': ('งานฉลองและแขก', 'Celebrations and guests'),
}
SECTION_ORDER = {
    'dialogs': ['Знакомство и общение', 'Город и транспорт', 'Покупки и еда', 'Быт и услуги', 'Работа и учёба',
                'Здоровье', 'Праздники и гости'],
    'grammar': ['Письмо и тоны', 'Слово и предложение', 'Имя, число и счёт', 'Глагол', 'Сложное предложение', 'Живой язык'],
    'civics': ['Государство и право', 'Право в повседневной жизни', 'Для иностранцев в Таиланде', 'Обществознание'],
    'culture': ['Повседневная жизнь', 'Праздники', 'Религия и обряды', 'Искусство и наследие'],
}

# Уровень темы, если в xlsx нет колонки «Уровень».
DEFAULT_CEFR = {'grammar': 'A1', 'culture': 'A2', 'history': 'B1', 'civics': 'B1'}
CEFR_OK = {'A1', 'A2', 'B1', 'B2'}

# Тайские термины темы: тайские слова в скобках в русском тексте — «вай (ไหว้)», «(ศาลพระภูมิ)».
# Те, что есть в словаре, после прочтения темы попадают в ближайшую очередь заучивания.
TERM_RE = re.compile(r'\(([^()]{2,80})\)')
LAT = re.compile(r'[A-Za-zА-Яа-яЁё]')
FI = re.compile(r'[\u0E01-\u0E2E]')


def unit_terms(*texts):
    out = set()
    for text in texts:
        for m in TERM_RE.finditer(text or ''):
            for part in re.split(r'[,;/]| или | и ', m.group(1)):
                part = part.strip(' «»"\'.')
                if not part or LAT.search(part) or not FI.search(part) or re.search(r'\d', part) or len(part) > 40:
                    continue
                k = key_uz(part)
                if k and len(k) >= 2:
                    out.add(k)
    return sorted(out)


# Шаблоны поиска примеров в словаре (регулярные выражения PostgreSQL по тайскому тексту примера).
# Тайский пишется без пробелов между словами, поэтому шаблоны — просто характерные слова и знаки темы.
GRAMMAR_PATTERNS = {
    1: r'[เแโใไ]', 2: r'[ขฉถผฝศษสห]', 3: r'[าีืู]', 4: r'(รถ|บาท|ภาพ|ปาก|รัก|อาหาร)', 5: r'[่้๊๋]',
    6: r'[๊๋]|ไม่|ข้าว|น้ำ|บ้าน', 7: r'ๆ|ฯ|์|ห[งญนมยรลว]|อย่า|อยู่|อยาก',
    8: r'(กิน|ไป|ชอบ|ดื่ม)', 9: r'(ผม|ฉัน|ดิฉัน|คุณ|เขา|เรา|พวกเขา|พี่|น้อง)', 10: r'(ครับ|ค่ะ|คะ|นะ|จ้ะ|จ้า)',
    11: r'(เป็น|คือ|อยู่|มี)', 12: r'(ไม่|อย่า|ห้าม)', 13: r'(ไหม|หรือเปล่า|หรือยัง|ใช่ไหม|เหรอ|ได้ไหม)',
    14: r'(อะไร|ใคร|ที่ไหน|เมื่อไร|ทำไม|อย่างไร|ยังไง|เท่าไร|กี่)',
    15: r'(หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน|[0-9])',
    16: r'(หนึ่ง|สอง|สาม|สี่|ห้า|[0-9])(คน|ตัว|อัน|เล่ม|คัน|ใบ|ลูก|แก้ว|ขวด|ห้อง|ที่|จาน|หลัง|เครื่อง)',
    17: r'(นี้|นั้น|โน้น|นี่|นั่น|โน่น)', 18: r'(มาก|จัง|เกินไป|นิดหน่อย|ๆ)',
    19: r'(โมง|ทุ่ม|เที่ยง|นาฬิกา|วันจันทร์|วันอังคาร|วันพุธ|วันพฤหัส|วันศุกร์|วันเสาร์|วันอาทิตย์)',
    20: r'(ใน|บน|ใต้|ข้าง|ระหว่าง|ใกล้|ไกล|ซ้าย|ขวา|ตรงข้าม)', 21: r'(จะ|กำลัง|แล้ว|เคย|เพิ่ง|ยังไม่)',
    22: r'(อยาก|ต้อง|ควร|อาจจะ|ได้|สามารถ|ขอ)', 23: r'(ขึ้น|ลง|ออกไป|เข้ามา|มาหา|ไปหา)',
    24: r'(กว่า|ที่สุด|เท่ากัน|เหมือน|ต่างกัน)', 25: r'(ไม่ทัน|ไม่ไหว|ไม่ออก|ไม่เจอ|หมด|เสร็จ|ไม่เห็น)',
    26: r'(ถูก|โดน|ทำให้|ให้)', 27: r'(และ|แต่|หรือ|เพราะ|เลย|จึง|แล้วก็)',
    28: r'(ถ้า|เมื่อ|ตอนที่|ก่อน|หลังจาก|จนกว่า)', 29: r'(ที่|ซึ่ง)', 30: r'(การ|ความ|ผู้|นัก)', 31: r'ว่า',
    32: r'(สิ|ล่ะ|เหรอ|หรอก|เนอะ|มั้ง|เลย)', 33: r'(ทาน|รับประทาน|ทรง|เสด็จ|กรุณา|เชิญ)',
    34: r'(เนื่องจาก|จึง|ดังนั้น|อย่างไรก็ตาม|กรุณา|ขออภัย)', 35: r'(555|ชิล|เป๊ะ|ปัง|งง|โอเค)',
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
    """В узбекской версии здесь приводились апострофы oʻ gʻ ʼ. Для тайского текста — только NFC и пробелы."""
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
            title_uz = col(r, 'หัวข้อ (ภาษาไทย)')
            title_en = col(r, 'Topic (English)')
            ex = ('Экспресс-объяснение (русский)', 'คำอธิบายสั้น (ภาษาไทย)', 'Express explanation (English)')
            de = ('Подробное объяснение (русский)', 'คำอธิบายละเอียด (ภาษาไทย)', 'Detailed explanation (English)')
            tasks = [(f'Задание {k} (русский)', f'แบบฝึกหัด {k} (ภาษาไทย)', f'Task {k} (English)') for k in range(1, 6)]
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
