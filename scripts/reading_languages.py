"""Offline reading editions. Only public copy extracted at build time enters the models."""
import hashlib
import json
import os
from pathlib import Path
import re
from urllib.request import urlopen
from zipfile import ZipFile

from opencc import OpenCC

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / ".bilingual/model/en_ko"
ARCHIVE_SHA = "e03d8e65e6d44525ec5808c3409fcf8728c76c2c76925372b6d3dc3278de17fc"
CACHE = ROOT / ".bilingual/ko.json"


def sentences(value):
    value = " ".join(value.replace("⁇", "·").split())
    for sentence in re.split(r"(?<=[.?!])\s+(?=[A-Z0-9])", value):
        while len(sentence) > 800:
            end = sentence.rfind(" ", 0, 800)
            if end < 1:
                break
            yield sentence[:end]
            sentence = sentence[end + 1:]
        if sentence:
            yield sentence


def translate_missing(strings, cache):
    import ctranslate2
    import sentencepiece
    if not (MODEL / "model/model.bin").exists():
        MODEL.parent.mkdir(parents=True, exist_ok=True)
        archive = MODEL.parent / "en-ko.zip"
        with urlopen("https://argos-net.com/v1/translate-en_ko-1_1.argosmodel", timeout=90) as response:
            archive.write_bytes(response.read())
        if hashlib.sha256(archive.read_bytes()).hexdigest() != ARCHIVE_SHA:
            raise ValueError("Unexpected Korean model checksum")
        with ZipFile(archive) as files:
            files.extractall(MODEL.parent)
    encoder = sentencepiece.SentencePieceProcessor(model_proto=(MODEL / "sentencepiece.model").read_bytes())
    translator = ctranslate2.Translator(os.path.relpath(MODEL / "model"), compute_type="int8",
                                        inter_threads=min(4, os.cpu_count() or 1), intra_threads=1)
    for start in range(0, len(strings), 256):
        batch = strings[start:start + 256]
        tokens = encoder.encode(batch, out_type=str)
        results = translator.translate_batch(tokens, beam_size=1, max_batch_size=32,
            max_decoding_length=min(512, max(map(len, tokens))*2+16), repetition_penalty=1.08)
        for text, result in zip(batch, results):
            cache[text] = encoder.decode(result.hypotheses[0]).strip()
        if start % 4096 == 0:
            print("KO", start, "/", len(strings), flush=True)
    CACHE.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")


def dictionaries(english, wanted):
    overrides = json.loads((ROOT / "src/data/i18n/ko-overrides.json").read_text(encoding="utf-8"))
    simplified = OpenCC("t2s")
    # OpenCC handles character variants without rewriting Taiwan-specific terminology.
    hans = {s: simplified.convert(s) for s in wanted}
    for char in set("".join(wanted)):
        if "\u3400" <= char <= "\u9fff":
            hans.setdefault(char, simplified.convert(char))
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    segments = {s: list(sentences(english[s])) for s in wanted if s not in overrides}
    missing = sorted({v for group in segments.values() for v in group if v not in cache
                      and re.search("[A-Za-z]{2}", v) and not v.startswith("https://")}, key=len)
    if missing:
        translate_missing(missing, cache)

    def render(v):
        result = cache.get(v, v).replace("⁇", "·")
        # Avoid repeating model output or publishing changed amounts and dates.
        if not result or re.search(r"(.{3,60}?)\1{3}", result) or re.findall(r"\d+", v) != re.findall(r"\d+", result):
            return v
        return result

    korean = {s: " ".join(render(v) for v in group) for s, group in segments.items()}
    korean.update(overrides)
    return {"zh-hans": hans, "ko": korean}
