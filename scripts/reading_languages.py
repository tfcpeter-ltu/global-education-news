"""Offline reading editions. Only public copy extracted at build time enters the models."""
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
from urllib.request import Request, urlopen
from zipfile import ZipFile

from opencc import OpenCC

ROOT = Path(__file__).resolve().parents[1]
MODELS = {
    "th": ("translate-en_th-1_9", "translate-en_th-1_9", "b0fd94eceb04b967b91c2c7d8d1f7b5493c25362e43027a52649242385d0b2a3"),
    "hi": ("en_hi", "translate-en_hi-1_1", "60470a003a9c7339db8c060ed8eafc7cf999ba90dfa5dceebd8d0a4f75f1d3f0"),
    "ar": ("en_ar", "translate-en_ar-1_0", "e2a6e84337f7ebbb55f9dc61dcba3a861c0d786ae5a46fa198fd8d6473f5c775"),
    "ko": ("en_ko", "translate-en_ko-1_1", "e03d8e65e6d44525ec5808c3409fcf8728c76c2c76925372b6d3dc3278de17fc"),
    "ja": ("en_ja", "translate-en_ja-1_1", "16300cc4eaa85320520cabcf433b63d01be40ef6966251de72043a083408f716"),
    "vi": ("translate-en_vi-1_9", "translate-en_vi-1_9", "86957101aa4099aa9a1a7492e41987d938d3cf0fdaf4fb684c0797a9d567dd16"),
}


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


def translate_missing(strings, cache, locale, beam=1):
    directory, package, checksum = MODELS[locale]
    model = ROOT / ".bilingual/model" / directory
    import ctranslate2
    import sentencepiece
    if not (model / "model/model.bin").exists():
        model.parent.mkdir(parents=True, exist_ok=True)
        archive = model.parent / f"en-{locale}.zip"
        errors = []
        for host in ("https://data.argosopentech.com/argospm/v1/", "https://argos-net.com/v1/"):
            try:
                request = Request(host + package + ".argosmodel",
                                  headers={"User-Agent": "GlobalEducationNews-BilingualBuild/1.0"})
                with urlopen(request, timeout=90) as response:
                    archive.write_bytes(response.read())
                if hashlib.sha256(archive.read_bytes()).hexdigest() != checksum:
                    raise ValueError(f"Unexpected {locale} model checksum")
                break
            except (OSError, ValueError) as error:
                errors.append(str(error))
        else:
            if locale in ("th","hi","ar"): raise RuntimeError(errors)
            print(f"::warning::{locale} model unavailable. New phrases retain the English edition: " + "; ".join(errors))
            return
        with ZipFile(archive) as files:
            files.extractall(model.parent)
    encoder = sentencepiece.SentencePieceProcessor(model_proto=(model / "sentencepiece.model").read_bytes())
    translator = ctranslate2.Translator(os.path.relpath(model / "model"), compute_type="int8",
                                        inter_threads=min(4, os.cpu_count() or 1), intra_threads=1)
    for start in range(0, len(strings), 256):
        batch = strings[start:start + 256]
        tokens = encoder.encode(batch, out_type=str)
        results = translator.translate_batch(tokens, beam_size=beam, max_batch_size=32,
            max_decoding_length=min(512, max(map(len, tokens))*2+16), repetition_penalty=1.08)
        for text, result in zip(batch, results):
            cache[text] = encoder.decode(result.hypotheses[0]).strip()
        if start % 4096 == 0:
            print(locale, start, "/", len(strings), flush=True)
    if beam == 1 and os.environ.get(f"UPDATE_{locale.upper()}_SEED") != "1":
        (ROOT / f".bilingual/{locale}.json").write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")


def dictionaries(english, wanted, news):
    simplified = OpenCC("t2s")
    # OpenCC handles character variants without rewriting Taiwan-specific terminology.
    hans = {s: simplified.convert(s) for s in wanted}
    for char in set("".join(wanted)):
        if "\u3400" <= char <= "\u9fff":
            hans.setdefault(char, simplified.convert(char))
    return {"zh-hans": hans, **{code: edition(english, wanted, code, news) for code in MODELS}}


def edition(english, wanted, locale, news):
    overrides = json.loads((ROOT / f"src/data/i18n/{locale}-overrides.json").read_text(encoding="utf-8"))
    path = ROOT / f".bilingual/{locale}.json"
    cache = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    # Seed only sentences extracted from the public English edition. A changed
    # sentence automatically misses the cache and gets a new translation.
    seed = ROOT / f"src/data/i18n/{locale}-sentences.json.gz"
    if seed.exists():
        with gzip.open(seed, "rt", encoding="utf-8") as fp:
            cache.update(json.load(fp))
    segments = {s: list(sentences(english[s])) for s in wanted if s not in overrides}
    missing = sorted({v for group in segments.values() for v in group if v not in cache
                      and re.search("[A-Za-z]{2}", v) and not v.startswith("https://")}, key=len)
    if missing:
        translate_missing(missing, cache, locale)
    if os.environ.get(f"UPDATE_{locale.upper()}_SEED") == "1":
        subset = {v: cache[v] for group in segments.values() for v in group if v in cache}
        seed.write_bytes(gzip.compress(json.dumps(subset, sort_keys=True, ensure_ascii=False).encode(), mtime=0))

    def render(v):
        result = cache.get(v, v).replace("⁇", "·")
        if locale in ("vi","th"):
            result = " ".join(result.replace("▁", " ").split())
        if locale == "ja":
            result = result.replace("。.", "。").replace("、,", "、")
        # Avoid repeating model output or publishing changed amounts and dates.
        if not result or re.search(r"(.{3,60}?)\1{3}", result) or re.findall(r"\d+", v) != re.findall(r"\d+", result):
            return v
        return result

    translated = {s: " ".join(render(v) for v in group) for s, group in segments.items()}
    if locale in ('ar','th','hi'):
        script = {'ar':'[ء-ي]', 'th':'[ก-๛]', 'hi':'[ऀ-ॿ]'}[locale]
        retry = {v for k,group in segments.items() if k in news and not re.search(script, translated[k])
                 for v in group if re.search('[A-Za-z]{3}', v) and not v.startswith('https://')}
        if retry:
            previous = cache
            cache = {}
            translate_missing(sorted(retry,key=len),cache,locale,beam=4)
            for key,group in segments.items():
                if key in news and not re.search(script, translated[key]) and any(v in retry for v in group):
                    candidate = " ".join(render(v) for v in group)
                    if re.search(script,candidate):
                        translated[key] = candidate
            cache = previous
    translated.update(overrides)
    return translated
