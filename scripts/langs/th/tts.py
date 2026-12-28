#!/usr/bin/env python3
"""Озвучка слов и примеров, у которых ещё нет аудио (запускается workflow «Озвучка» в GitHub Actions).

Тайская версия: готовой озвучки нет, поэтому озвучивается весь словарь — слова и примеры, у которых
ещё нет файла (за несколько запусков: ограничение --limit бережёт бесплатный сервис).
Список берётся из data/build/words.csv и examples.csv (результат scripts/build_vocab.py): строки с audio_ok = f,
кроме скрытых примеров и уже озвученных файлов из data/audio_voiced.txt.

Голос: бесплатно и без регистрации — Microsoft (edge-tts, th-TH-PremwadeeNeural — женский, по умолчанию;
th-TH-NiwatNeural — мужской). Google (gTTS) тоже озвучивает тайский: --engine gtts.
PremwadeeNeural часть слов не произносит: сервис каждый раз обрывает соединение, повторы не помогают.
Такие файлы после второй неудачи озвучивает Google (тоже женский голос).
Перезаписать готовые файлы (например, другим голосом): внести их имена в data/th/audio_redo.txt. Старый звук
работает, пока не готов новый; перезаписанные имена из списка убираются.
Имена файлов — как в приложении: word_<id>.mp3 и word_<id>_ex<n>.mp3.

Запуск: python3 scripts/langs/th/tts.py --out out/audio [--engine edge|gtts] [--voice th-TH-PremwadeeNeural] [--limit 3000]
Готовые имена дописываются в data/audio_voiced.txt — повторный запуск продолжает с того места, где остановился.
"""
import argparse
import asyncio
import csv
import random
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]          # корень репозитория (скрипт лежит в scripts/langs/th/)
LANG_CODE = "th"
DATA = ROOT / "data" / LANG_CODE
BUILD = DATA / "build"
VOICED = DATA / "audio_voiced.txt"
REDO = DATA / "audio_redo.txt"
WORKERS = 4                                         # одновременных запросов к сервису
# Ошибки edge-tts, при которых голос не может произнести именно этот текст
NO_VOICE = {"ConnectionClosedBeforeAudio", "NoAudioReceived"}


def names(path: Path) -> list[str]:
    return path.read_text(encoding="utf-8").split() if path.exists() else []


def speakable(text: str) -> str:
    """Для синтеза: текст NFC без лишних пробелов; квадратные скобки пропуска (если остались) убраны."""
    import unicodedata
    return " ".join(unicodedata.normalize("NFC", str(text)).replace("[", "").replace("]", "").split())


def todo_list():
    voiced, redo = set(names(VOICED)), set(names(REDO))
    items = []

    def add(name, text, audio_ok):
        if name in redo or (audio_ok == "f" and name not in voiced):
            items.append((name, text))

    with open(BUILD / "words.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            add(f"word_{r['id']}.mp3", r["uz"], r["audio_ok"])
    with open(BUILD / "examples.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r["is_hidden"] == "f":
                add(f"word_{r['word_id']}_ex{r['n']}.mp3", r["uz"], r["audio_ok"])
    return items


def gtts_ok() -> bool:
    try:
        from gtts.lang import tts_langs
        return "th" in tts_langs()
    except Exception as e:  # noqa: BLE001
        print("gTTS недоступен:", e)
        return False


def say_gtts(text: str, path: Path):
    from gtts import gTTS
    gTTS(speakable(text), lang="th").save(str(path))


def say_edge(text: str, path: Path, voice: str):
    import edge_tts
    asyncio.run(edge_tts.Communicate(speakable(text), voice).save(str(path)))


def voice_one(name: str, text: str, path: Path, engine: str, voice: str) -> str | None:
    """Озвучивает один файл. Возвращает сервис, которым он озвучен, или None, если не получилось."""
    refused = 0
    for attempt in range(6):
        use = "gtts" if engine == "gtts" or refused >= 2 else "edge"
        try:
            if use == "gtts":
                say_gtts(text, path)
            else:
                say_edge(text, path, voice)
            if path.stat().st_size < 500:
                raise RuntimeError("слишком короткий файл")
            # бережно к бесплатному сервису
            time.sleep((0.4 if use == "gtts" else 0.15) + random.random() * 0.4)
            return use
        except Exception as e:  # noqa: BLE001 — сеть, лимит запросов: ждём и пробуем снова
            if use == "edge" and type(e).__name__ in NO_VOICE:
                refused += 1
                time.sleep(1)
                continue
            if attempt < 5:
                wait = 5 * (attempt + 1) + random.random() * 3
                print(f"  {name}: {str(e)[:200]} — повтор через {wait:.0f} c")
                time.sleep(wait)
    path.unlink(missing_ok=True)                    # неполный файл не должен попасть в репозиторий с аудио
    print(f"  {name}: пропущен, будет озвучен при следующем запуске")
    return None


def save(done: list[str]):
    """Отмечает готовые файлы: дописывает новые в audio_voiced.txt и убирает перезаписанные из audio_redo.txt."""
    voiced = set(names(VOICED))
    with open(VOICED, "a", encoding="utf-8") as f:
        f.write("".join(n + "\n" for n in done if n not in voiced))
    if REDO.exists():
        ready = set(done)
        REDO.write_text("".join(n + "\n" for n in names(REDO) if n not in ready), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="out/audio")
    ap.add_argument("--engine", default="edge", choices=["gtts", "edge"])
    ap.add_argument("--voice", default="th-TH-PremwadeeNeural")
    ap.add_argument("--limit", type=int, default=1000, help="не больше стольких файлов за запуск (защита от лимитов сервиса)")
    a = ap.parse_args()

    items = todo_list()
    print(f"Озвучить: {len(items)} файлов; за этот запуск — до {a.limit}")
    if not items:
        return
    engine = a.engine
    if engine == "gtts" and not gtts_ok():
        print("Google не озвучивает этот язык через gTTS — переключаюсь на голос Microsoft", a.voice)
        engine = "edge"

    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    batch = items[: a.limit]
    done, failed, google = [], [], 0
    with ThreadPoolExecutor(WORKERS) as pool:
        jobs = {pool.submit(voice_one, name, text, out / name, engine, a.voice): name for name, text in batch}
        for k, job in enumerate(as_completed(jobs), start=1):
            used = job.result()
            if used:
                done.append(jobs[job])
                google += used == "gtts" and engine == "edge"
            else:
                failed.append(jobs[job])
            if k % 50 == 0:
                print(f"  {k}/{len(batch)}")
                # сохраняем по ходу: если запуск прервётся, готовое не потеряется
                save(done)
                done = []
    save(done)

    left = len(items) - len(batch) + len(failed)
    print(f"Готово. Голос: {'Google (gTTS)' if engine == 'gtts' else 'Microsoft ' + a.voice}. "
          f"Голосом Google вместо Microsoft: {google}. Ошибок: {len(failed)}. Осталось: {left}")
    if failed:
        print("Не получилось:", ", ".join(failed[:30]))
    if len(failed) == len(batch):
        sys.exit(1)


if __name__ == "__main__":
    main()
