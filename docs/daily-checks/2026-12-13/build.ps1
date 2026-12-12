$ErrorActionPreference='Stop'
$env:PYTHONPATH='C:/Users/User/AppData/Local/Temp/globalednews-20261213-python'
$py='C:/Users/User/AppData/Local/Programs/Python/Python314/python.exe'
node scripts/check-news-depth.mjs
if ($LASTEXITCODE) {exit $LASTEXITCODE}
node scripts/generate-scholarship-seed.mjs
node node_modules/astro/bin/astro.mjs build
if ($LASTEXITCODE) {exit $LASTEXITCODE}
node scripts/unify-study-navigation.mjs
node scripts/bilingual-extract-js.mjs
& $py scripts/build-bilingual.py --extract
if ($LASTEXITCODE) {exit $LASTEXITCODE}
& $py scripts/build-bilingual.py
if ($LASTEXITCODE) {exit $LASTEXITCODE}
node scripts/build-social-previews.mjs
if ($LASTEXITCODE) {exit $LASTEXITCODE}
& $py scripts/finalize-search-index.py
& $py scripts/test-search-index.py
if ($LASTEXITCODE) {exit $LASTEXITCODE}
& $py scripts/test-bilingual.py
if ($LASTEXITCODE) {exit $LASTEXITCODE}
& $py scripts/test-education-seo.py
if ($LASTEXITCODE) {exit $LASTEXITCODE}
node scripts/test-scholarship-status.mjs
if ($LASTEXITCODE) {exit $LASTEXITCODE}
