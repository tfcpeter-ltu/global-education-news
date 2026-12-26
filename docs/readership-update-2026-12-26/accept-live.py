import json
from pathlib import Path
from datetime import datetime, timezone
from urllib.request import Request, urlopen

base = 'https://globalednews.com'
def fetch(path):
    with urlopen(Request(base + path, headers={'User-Agent': 'GlobalEdNews acceptance check', 'Cache-Control': 'no-cache'}), timeout=45) as r:
        return r.read().decode('utf-8')

data = json.loads(fetch('/data/analytics-summary.json'))
assert data['audiencePeriod'] == 'all-time'
assert data['audienceDisplay'] == 'ready'
assert data['articlePeriod'] == 'rolling-7-days'
assert data['startDate'] < data['endDate']
assert data['totalSessions'] > 0
assert data['totalUsers'] is None or data['totalUsers'] > 0
assert data['aggregation'] == 'archived-years-plus-current-year'
archive = json.loads(fetch('/data/analytics-yearly.json'))
assert archive['propertyId'] == '552079571'
assert archive['firstDataDate'] == data['startDate']
assert sum(year['totalSessions'] for year in archive['years'].values()) == data['totalSessions']
assert sum(year['views'] for year in archive['years'].values()) == data['totalViews']
by_country = {}
for year in archive['years'].values():
    for country in year['countries']:
        key = country['countryCode'] or country['mapName']
        by_country[key] = by_country.get(key, 0) + country['sessions']
assert {c['countryCode'] or c['mapName']: c['sessions'] for c in data['countries']} == by_country
assert len(data['countries']) > 10
for country in data['countries']:
    assert abs(country['share'] - country['sessions'] / data['totalSessions'] * 100) <= .051
checks = []
for path in ['/', '/en/', '/news/', '/scholarships/', '/about/', '/contact/', '/newsletter/', '/taiwan-universities/', '/study-abroad/']:
    html = fetch(path)
    if path in ['/', '/en/']:
        assert 'reader-period' in html and "data.audiencePeriod === 'all-time'" in html
        assert '顯示近 7 日彙整資料' not in html
        assert 'countries.slice(0, 10)' not in html
    if path != '/en/':
        assert '環球國際教育新聞網' in html, path
    checks.append({'path': path, 'status': 'PASS'})
result = {'verifiedAt': datetime.now(timezone.utc).isoformat(), 'checks': checks, 'summary': data, 'annualArchive': archive}
Path(__file__).with_name('live-acceptance.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(json.dumps({'status': 'PASS', 'startDate': data['startDate'], 'endDate': data['endDate'], 'countries': len(data['countries']), 'totalUsers': data['totalUsers'], 'totalSessions': data['totalSessions'], 'pages': len(checks)}, ensure_ascii=False))
