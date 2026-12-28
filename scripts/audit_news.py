"""Check news text against the original at every build. Flags are not semantic verdicts."""
import re
import json
from collections import Counter
from pathlib import Path

SCRIPTS = {'hi': '[ऀ-ॿ]', 'ar': '[؀-ۿ]', 'th': '[ก-๛]'}


def numbers(text):
    return Counter(re.findall(r'[0-9]+', re.sub(r'(?<=\d),(?=\d{3}\b)', '', text)))


def audit(entries, editions):
    report = {}
    errors = []
    for slug, strings in entries.items():
        issues = []
        for index, source in enumerate(strings):
            for lang, pattern in SCRIPTS.items():
                value = editions[lang].get(source, '')
                flags = []
                if not value.strip() or '�' in value:
                    errors.append((slug, index, lang))
                    flags.append('missing-or-corrupt')
                if not re.search(pattern, value):
                    flags.append('check-script')
                if numbers(source) != numbers(value):
                    flags.append('check-numbers')
                if len(source) > 25 and not .45 <= len(value)/len(source) <= 5:
                    flags.append('check-length')
                if re.search(r'(.{5,45}?)\1{3}', value):
                    flags.append('repetition')
                if flags:
                    issues.append(dict(index=index, language=lang, flags=flags,
                                       source=source, translation=value))
        report[slug] = dict(segments=len(strings), issues=issues)
    Path('.bilingual/news-audit.json').write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding='utf8')
    counts = Counter((i['language'], f) for r in report.values()
                     for i in r['issues'] for f in i['flags'])
    print('News translation audit:', len(report), 'articles;', counts, flush=True)
    if not report or errors:
        raise ValueError(f'Check news extraction or missing translations: {errors[:10]}')
    if counts:
        print('::warning::Review possible translation discrepancies in news-audit.json')

