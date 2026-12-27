"""Формы казахских слов для таблиц «Формы глагола» и «Формы существительного».

Глагол (словарная форма — на -у: бару, оқу, ойлау, қою; у составных изменяется последнее слово: жұмыс істеу → жұмыс істеймін):
  pres  -ып жатыр        нақ осы шақ (настоящее «сейчас»)
  aor   -а/-е/-й          ауыспалы осы-келер шақ (настояще-будущее)
  neg   -ма/-ба/-па + й   ауыспалы шақ, отрицание
  past  -ды/-ді/-ты/-ті   жедел өткен шақ (прошедшее)
  perf  -ған/-ген/-қан/-кен   бұрынғы өткен шақ (прошедшее с результатом)
  fut   -мақ/-бақ/-пақ    мақсатты келер шақ (будущее намерения)
  cond  -са/-се           шартты рай (условное)
  imp   бұйрық рай        повелительное
  Лица: мен, сен, сіз, ол, біз, сендер.
  Основа: инфинитив без -у (бар-у, ойла-у); -ю после гласной — основа на -й (қою → қой), после и — на -и (кию → ки);
  ы/і-основы: оқу → оқы, тоқу → тоқы, есту → есті, тану → таны, толқу → толқы; звонкие б, г, ғ на конце основы оглушаются перед согласной
  и в повелительном (табу → тап, таптым; шығу → шық, шықты), б перед -ып → у (тауып); й + а → я (қояды).
Существительное: 7 падежей ед. и мн. числа (атау, ілік, барыс, табыс, жатыс, шығыс, көмектес) и принадлежность
  (менің, сенің, сіздің, оның, біздің). Учитываются сингармонизм, начальный согласный аффикса по последнему звуку основы
  и озвончение п, қ, к → б, ғ, г перед гласной (кітап → кітабым, тарақ → тарағы).

Используется scripts/langs/kk/build_vocab.py (колонка words.morph).
"""
import re

BACK_V = 'аоұыя'
FRONT_V = 'әеөүіэ'
VOICELESS = 'кқпстфхцчшщбвгдғ'     # конечные б в г д ғ (заимствования) — как глухие
SONOR = 'руйлмнң'                  # после них — начальный согласный «звонкого» ряда
LETTERS = 'а-яёәғқңөұүһі'
PERSONS = ['мен', 'сен', 'сіз', 'ол', 'біз', 'сендер']


def is_back(s: str) -> bool:
    """Твёрдый ряд по последней гласной. и — мягкий ряд (такси → таксиге, туризм → туризмге); у после гласной — согласный
    (тау), иначе гласная твёрдого ряда (клуб → клубқа); ю — твёрдый ряд."""
    s = s.lower()
    for i in range(len(s) - 1, -1, -1):
        c = s[i]
        if c in BACK_V:
            return True
        if c in FRONT_V or c == 'и':
            return False
        if c == 'у' and not (i > 0 and s[i - 1] in BACK_V + FRONT_V + 'иу'):
            return True
        if c == 'ю':
            return True
    return True


def hv(back: bool, b: str, f: str) -> str:
    return b if back else f


def last(s: str) -> str:
    return s[-1]


def ends_vowel(s: str) -> bool:
    return last(s) in BACK_V + FRONT_V + 'ю'


# ---------------------------------------------------------------- аффиксы с чередованием начального согласного
def k_type(s: str) -> str:
    """'v' — гласная, 's' — р й у л м н ң, 'z' — з ж, 't' — глухая."""
    c = last(s)
    if c in BACK_V + FRONT_V:
        return 'v'
    if c in 'ию':
        return 's'                      # и = ій/ый, ю = йу: как сонорный й
    if c in SONOR:
        return 's'
    if c in 'зж':
        return 'z'
    return 't'


def pers1(base: str, back: bool):
    """Личные окончания 1-го типа (мен -мын, сен -сың, сіз -сыз, ол —, біз -мыз, сендер -сыңдар)."""
    t = k_type(base)
    m = {'v': 'м', 's': 'м', 'z': 'б', 't': 'п'}[t]
    y = hv(back, 'ы', 'і')
    return [base + m + y + 'н', base + 'с' + y + 'ң', base + 'с' + y + 'з', base,
            base + m + y + 'з', base + 'с' + y + 'ң' + hv(back, 'дар', 'дер')]


def pers2(base: str, back: bool):
    """Личные окончания 2-го типа (прошедшее на -ды, условное): -м, -ң, -ңыз, —, -қ/-к, -ңдар."""
    y = hv(back, 'ы', 'і')
    return [base + 'м', base + 'ң', base + 'ң' + y + 'з', base, base + hv(back, 'қ', 'к'), base + 'ң' + hv(back, 'дар', 'дер')]


# ---------------------------------------------------------------- глаголы
YI_STEMS = {'оқу': 'оқы', 'тоқу': 'тоқы', 'есту': 'есті', 'қырқу': 'қырқы', 'толқу': 'толқы', 'шошу': 'шошы', 'тану': 'таны',
            'қасу': 'қасы'}
DROP_STEMS = {'қорқу': ('қорқ', 'қорық'), 'ерігу': ('ерік', 'ерік'), 'зерігу': ('зеріг', 'зерік'), 'зеригу': ('зеріг', 'зерік')}
DEVOICE = {'б': 'п', 'г': 'к', 'ғ': 'қ'}


def verb_stems(inf: str):
    """(основа перед гласной, основа перед согласной) или None."""
    w = inf
    if w in DROP_STEMS:
        return DROP_STEMS[w]
    if w in YI_STEMS:
        s = YI_STEMS[w]
        return s, s
    if w.endswith('ю') and len(w) >= 3:
        s = w[:-1] if w[-2] == 'и' else w[:-1] + 'й'
        return s, s
    if not w.endswith('у') or len(w) < 3:
        return None
    s = w[:-1]
    sc = s[:-1] + DEVOICE[s[-1]] if s[-1] in DEVOICE else s
    return s, sc


def vowel_stem(s: str) -> bool:
    """Основа на гласную (кроме у и и, которые ведут себя как согласные: жу-ып, ки-іп)."""
    return s[-1] in 'аеәыіоөұүя'


def verb_forms(word: str):
    """{'inf', 'stem', 'pres', 'aor', 'neg', 'past', 'perf', 'fut', 'cond', 'imp'} (по 6 лиц) или None."""
    w = re.sub(r'\s*\([^)]*\)', '', word).strip().lower()
    if not re.fullmatch(f'[{LETTERS}]+([ -][{LETTERS}]+)*', w):
        return None
    m = re.match(r'(.*[ -])?([^ -]+)$', w)
    pre, inf = (m.group(1) or ''), m.group(2)
    st = verb_stems(inf)
    if not st:
        return None
    sv, sc = st
    back = is_back(sc)
    y = hv(back, 'ы', 'і')
    vs = vowel_stem(sv)

    # деепричастие -ып/-іп/-п
    if vs:
        conv = sv + 'п'
    elif sv.endswith('б'):
        conv = sv[:-1] + 'у' + y + 'п'
    else:
        conv = sv + y + 'п'
    pres = [conv + ' ' + f for f in pers1('жатыр', True)]

    # ауыспалы: -а/-е/-й
    if vs:
        if sv[-1] in 'ыі':
            ab = sv[:-1] + 'и'            # оқы + й → оқи
        else:
            ab = sv + 'й'
        ol = ab + hv(back, 'ды', 'ді')
    else:
        a = hv(back, 'а', 'е')
        ab = (sv[:-1] + 'я') if (sv.endswith('й') and back) else sv + a
        ol = ab + hv(back, 'ды', 'ді')
    aor = pers1(ab, back)
    aor[3] = ol
    # отрицание ауыспалы: -ма/-ба/-па + й
    t = k_type(sc)
    neg_m = {'v': 'м', 's': 'м' if sc[-1] in 'рйулию' else 'б', 'z': 'б', 't': 'п'}[t]
    nb = sc + neg_m + hv(back, 'ай', 'ей')
    neg = pers1(nb, back)
    neg[3] = nb + hv(back, 'ды', 'ді')
    # прошедшее -ды
    d = 'т' if t == 't' else 'д'
    past = pers2(sc + d + y, back)
    # -ған
    g = {'v': hv(back, 'ған', 'ген'), 's': hv(back, 'ған', 'ген'), 'z': hv(back, 'ған', 'ген'), 't': hv(back, 'қан', 'кен')}[t]
    perf = pers1(sc + g, back)
    # -мақ
    mq = {'v': 'м', 's': 'м' if sc[-1] in 'рйулию' else 'б', 'z': 'б', 't': 'п'}[t] + hv(back, 'ақ', 'ек')
    fut = pers1(sc + mq, back)
    # условное -са
    cond = pers2(sc + hv(back, 'са', 'се'), back)
    # повелительное: мен, сен, сіз, ол, біз, сендер
    if vs:
        men = (sv[:-1] + 'и' + hv(back, 'ын', 'ін')) if sv[-1] in 'ыі' else sv + 'й' + hv(back, 'ын', 'ін')
        biz = (sv[:-1] + 'и' + hv(back, 'ық', 'ік')) if sv[-1] in 'ыі' else sv + 'й' + hv(back, 'ық', 'ік')
        siz = sv + 'ң' + y + 'з'
        sender = sv + 'ң' + hv(back, 'дар', 'дер')
    else:
        a = hv(back, 'а', 'е')
        base_a = (sv[:-1] + 'я') if (sv.endswith('й') and back) else sv + a
        men = base_a + 'й' + hv(back, 'ын', 'ін')
        biz = base_a + 'й' + hv(back, 'ық', 'ік')
        siz = sv + y + 'ң' + y + 'з'
        sender = sv + y + 'ң' + hv(back, 'дар', 'дер')
    imp = [men, sc, siz, sc + 'с' + y + 'н', biz, sender]

    pv = lambda forms: [pre + f for f in forms]
    return {'inf': w, 'stem': pre + sc,
            'pres': pv(pres), 'aor': pv(aor), 'neg': pv(neg), 'past': pv(past), 'perf': pv(perf), 'fut': pv(fut),
            'cond': pv(cond), 'imp': pv(imp)}


# ---------------------------------------------------------------- существительные
NO_VOICE = set('''клуб парк банк спорт концерт паспорт рецепт торт тест чек рок джаз диск код курс класс газ сок вокзал
  факт пакт штат кит такт ток бокс''' .split())


def case_endings(s: str, back: bool):
    """Падежи от основы s: атау, ілік, барыс, табыс, жатыс, шығыс, көмектес."""
    t = k_type(s)
    c = last(s)
    y = hv(back, 'ы', 'і')
    gen = {'v': 'н', 's': 'д', 'z': 'д', 't': 'т'}[t] + y + 'ң'
    acc = {'v': 'н', 's': 'д', 'z': 'д', 't': 'т'}[t] + y
    dat = hv(back, 'қа', 'ке') if t == 't' else hv(back, 'ға', 'ге')
    loc = hv(back, 'та', 'те') if t == 't' else hv(back, 'да', 'де')
    if t == 't':
        abl = hv(back, 'тан', 'тен')
    elif c in 'мнң':
        abl = hv(back, 'нан', 'нен')
    else:
        abl = hv(back, 'дан', 'ден')
    ins = 'пен' if t == 't' else ('бен' if t == 'z' else 'мен')
    return [s, s + gen, s + dat, s + acc, s + loc, s + abl, s + ins]


def voiced(n: str) -> str:
    """Основа перед гласной принадлежности: кітап → кітаб-, тарақ → тарағ-, жүрек → жүрег-."""
    if n in NO_VOICE or len(n) < 3:
        return n
    if n[-1] in 'пқк' and n[-2] in BACK_V + FRONT_V:
        return n[:-1] + {'п': 'б', 'қ': 'ғ', 'к': 'г'}[n[-1]]
    return n


def noun_forms(word: str):
    """{'sg': [7 падежей], 'pl': [7 падежей], 'poss': [менің, сенің, сіздің, оның, біздің]} или None."""
    w = re.sub(r'\s*\([^)]*\)', '', word).strip().lower()
    if not re.fullmatch(f'[{LETTERS}]+( [{LETTERS}]+)?', w):
        return None
    parts = w.split(' ')
    pre, n = ' '.join(parts[:-1]), parts[-1]
    if pre and n[-1] in 'ыі':
        return None                     # изафет (әуежай автобусы): падежи идут после -н-, таблица не строится
    if len(n) < 2 or not re.search('[аоұыяәеөүіэиуюё]', n):
        return None
    back = is_back(n)
    y = hv(back, 'ы', 'і')
    sg = case_endings(n, back)
    t = k_type(n)
    pl_suf = {'v': 'л', 's': 'л' if n[-1] in 'руйию' else 'д', 'z': 'д', 't': 'т'}[t] + hv(back, 'ар', 'ер')
    pls = n + pl_suf
    pl = case_endings(pls, back)
    if n[-1] in BACK_V + FRONT_V:
        poss = [n + 'м', n + 'ң', n + 'ң' + y + 'з', n + 'с' + y, n + 'м' + y + 'з']
    else:
        v = voiced(n)
        poss = [v + y + 'м', v + y + 'ң', v + y + 'ң' + y + 'з', v + y, v + y + 'м' + y + 'з']
    pv = lambda forms: [(pre + ' ' + f) if pre else f for f in forms]
    return {'sg': pv(sg), 'pl': pv(pl), 'poss': pv(poss)}


def _cap(word: str, f):
    """Если слово в словаре с заглавной (имена, названия), формы — тоже с заглавной."""
    w = word.strip()
    if not f or not w[:1].isupper():
        return f
    up = lambda x: x[:1].upper() + x[1:] if isinstance(x, str) else [y[:1].upper() + y[1:] for y in x]
    return {k: up(v) for k, v in f.items()}


def all_forms(word: str):
    """Все формы слова (для связи слов примеров со словарём)."""
    out = []
    for f in (verb_forms(word), noun_forms(word)):
        if not f:
            continue
        for k, v in f.items():
            if isinstance(v, list):
                out += v
    return out


def word_morph(uz: str, is_verb: bool, is_noun: bool):
    """Значение колонки words.morph: {'v': формы} у глаголов, {'n': формы} у существительных, иначе None."""
    if is_verb:
        f = _cap(uz, verb_forms(uz))
        return {'v': f} if f else None
    if is_noun:
        f = _cap(uz, noun_forms(uz))
        return {'n': f} if f else None
    return None
