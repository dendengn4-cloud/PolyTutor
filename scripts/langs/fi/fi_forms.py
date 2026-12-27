"""Формы финских слов для таблиц «Формы глагола» и «Формы существительного».

Формы готовы в data/fi/forms.json (собраны по типам склонения и спряжения Kotus, с чередованием ступеней
согласных и гармонией гласных; вариантные формы — через « / »: omenoiden / omenojen):
  глагол  {inf, type, pres[6], neg[6], past[6], perf[6], cond[6], imp[4], pass[2], ptc}
          лица: minä, sinä, hän, me, te, he; imp: sinä, te, älä …, älkää …; pass: настоящее, прошедшее;
          type — тип спряжения 1–6; ptc — причастие на -nut/-nyt (перфект)
  сущ.    {sg[11], pl[11], poss[6]} — падежи: nominatiivi, genetiivi, partitiivi, inessiivi, elatiivi, illatiivi,
          adessiivi, ablatiivi, allatiivi, essiivi, translatiivi; poss: -ni, -si, -nsa, -mme, -nne, -nsa
Глагольная фраза (pitää kiinni) спрягается по первому слову. Существительные только во мн. ч. (housut) — без таблицы.

Используется scripts/langs/fi/build_vocab.py (колонка words.morph, поиск пропуска в примерах).
"""
import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path

FORMS = Path(__file__).resolve().parents[3] / "data" / "fi" / "forms.json"


@lru_cache(maxsize=1)
def _data():
    if not FORMS.exists():
        return {"nouns": {}, "verbs": {}}
    return json.loads(FORMS.read_text(encoding="utf-8"))


def lemma(word: str) -> str:
    """Словарная форма без пояснения в скобках и вариантов через запятую: «lasi (materiaali)» → «lasi»."""
    w = unicodedata.normalize("NFC", str(word)).strip()
    w = re.sub(r"\s*\([^)]*\)", "", w).split(",")[0].strip()
    return re.sub(r"\s+", " ", w)


def verb_forms(word: str):
    return _data()["verbs"].get(lemma(word))


def noun_forms(word: str):
    return _data()["nouns"].get(lemma(word))


def stems(word: str) -> set:
    """Основы существительного для поиска форм с притяжательным суффиксом (esimieheltäsi → esimiehe-)."""
    f = noun_forms(word)
    if not f:
        return set()
    out = set()
    for x in (f["sg"][1], f["sg"][9]):                 # генитив без -n, эссив без -na/-nä
        for p in x.split(" / "):
            p = p.strip()
            st = p[:-1] if p.endswith("n") else p[:-2]
            if len(st) >= 4:
                out.add(st)
    return out


def all_forms(word: str) -> set:
    """Все формы слова (каждая вариантная форма отдельно); у прочих слов — формы для поиска в примерах."""
    out = set(_data().get("extra", {}).get(lemma(word).lower(), []))
    for f in (verb_forms(word), noun_forms(word)):
        if not f:
            continue
        for k, v in f.items():
            if isinstance(v, list):
                for x in v:
                    out.update(p.strip() for p in x.split(" / ") if p.strip())
            elif k in ("inf", "ptc") and isinstance(v, str):
                out.add(v)
    return out


def word_morph(uz: str, is_verb: bool, is_noun: bool):
    """Значение колонки words.morph: {'v': формы} у глаголов, {'n': формы} у существительных, иначе None."""
    if is_verb:
        f = verb_forms(uz)
        return {"v": f} if f else None
    if is_noun:
        f = noun_forms(uz)
        return {"n": f} if f else None
    return None
