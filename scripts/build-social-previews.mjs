import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = path.resolve('dist');
const origin = 'https://globalednews.com';
const prepare = process.argv.includes('--prepare');
const cacheDir = path.resolve('public/images/share-photos');
const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const decode = text => text.replace(/&amp;/g, '&');
const defaultPhoto = '/images/social/2026-10-02/ucla-royce-hall.jpg';
async function* pages(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* pages(file);
    else if (entry.name.endsWith('.html')) yield file;
  }
}
const jobs = [];
for await (const file of pages(root)) {
  const html = await fs.readFile(file, 'utf8');
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  if (!title || !/<\/head>/i.test(html) || /<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) continue;
  const hero = html.match(/<figure[^>]*class="article-hero-image"[^>]*>[\s\S]*?<img[^>]*src="([^"]+)"/i)?.[1];
  const og = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i)?.[1];
  let source = decode(hero || og || defaultPhoto);
  if (!hero && (/news-og\.jpg|social-preview\.jpg|\/images\/share\/|\.svg(?:\?|$)/i.test(source))) source = defaultPhoto;
  jobs.push({ file, html, title, source, hero });
}
await fs.mkdir(cacheDir, { recursive: true });
await fs.mkdir(path.join(root, 'images/share-photos'), { recursive: true });
const sources = [...new Set(jobs.map(j => j.source))];
const photos = new Map();
const failures = [];
async function photo(source) {
  const key = createHash('sha256').update(source).digest('hex').slice(0, 24) + '.jpg';
  const cached = path.join(cacheDir, key);
  let bytes;
  try { bytes = await fs.readFile(cached); }
  catch {
    const url = new URL(source, origin);
    if (url.origin === origin) bytes = await fs.readFile(path.join('public', decodeURIComponent(url.pathname)));
    else {
      if (!prepare) throw new Error('Remote photo is not cached; run --prepare and commit the photo before deployment');
      if (url.hostname === 'commons.wikimedia.org' && url.pathname.includes('/Special:Redirect/file/')) {
        const name = decodeURIComponent(url.pathname.split('/Special:Redirect/file/')[1]).replace(/ /g, '_');
        const hash = createHash('md5').update(name).digest('hex');
        url.href = `https://upload.wikimedia.org/wikipedia/commons/${hash[0]}/${hash.slice(0, 2)}/${encodeURIComponent(name)}`;
      }
      if (url.hostname === 'upload.wikimedia.org' && !url.pathname.includes('/thumb/')) {
        const name = decodeURIComponent(url.pathname.split('/').pop()).replace(/ /g, '_');
        const hash = createHash('md5').update(name).digest('hex');
        const filename = encodeURIComponent(name);
        url.href = `https://thumb.wikimedia.org/wikipedia/commons/thumb/${hash[0]}/${hash.slice(0, 2)}/${filename}/1280px-${filename}`;
      }
      const response = await fetch(url, { headers: { 'User-Agent': 'GlobalEducationNews/1.0 (editorial photo cache)' }, signal: AbortSignal.timeout(20000) });
      if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`Photo download failed: ${response.status}`);
      bytes = Buffer.from(await response.arrayBuffer());
    }
    const metadata = await sharp(bytes).metadata();
    if (!['jpeg', 'png', 'webp', 'avif', 'tiff'].includes(metadata.format)) throw new Error('A raster photograph is required; SVG/text cards are not photos');
    bytes = await sharp(bytes).rotate().resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 88 }).toBuffer();
    if (prepare) await fs.writeFile(cached, bytes);
  }
  const metadata = await sharp(bytes).metadata();
  const stats = await sharp(bytes).stats();
  if (metadata.width !== 1200 || metadata.height !== 630 || stats.channels.every(c => c.stdev < 5)) throw new Error('Blank or invalid photo');
  await fs.writeFile(path.join(root, 'images/share-photos', key), bytes);
  photos.set(source, `${origin}/images/share-photos/${key}`);
}
let index = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (index < sources.length) {
    const source = sources[index++];
    try { await photo(source); }
    catch (error) { failures.push({ source, error: error.message, pages: jobs.filter(j => j.source === source).map(j => path.relative(root, j.file)) }); }
  }
}));
if (failures.length) {
  await fs.mkdir('tmp', { recursive: true });
  await fs.writeFile('tmp/photo-preview-failures.json', JSON.stringify(failures, null, 2));
  throw new Error(`${failures.length} photo sources failed; see tmp/photo-preview-failures.json. No text-card fallback is allowed.`);
}
for (const job of jobs) {
  let html = job.html;
  const image = photos.get(job.source);
  if (job.hero) html = html.replaceAll(escape(job.source), image).replaceAll(job.source, image);
  if (!/property=["']og:title["']/i.test(html)) html = html.replace(/<\/head>/i, `<meta property="og:title" content="${escape(job.title)}"></head>`);
  html = html.replace(/<meta\b[^>]*(?:property|name)=["'](?:og:image(?::[\w]+)?|twitter:image(?::[\w]+)?)["'][^>]*>/gi, '');
  const tags = `<meta property="og:image" content="${image}"><meta property="og:image:secure_url" content="${image}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${escape(job.title)}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${escape(job.title)}"><meta name="social-preview-kind" content="photograph">`;
  html = html.replace(/<\/head>/i, tags + '</head>');
  const locale = html.match(/<html\b[^>]*\blang=["'](zh-Hans|ja|vi|ko|en|th|hi|ar)["']/i)?.[1].toLowerCase();
  const prefix = locale ? '/' + locale : '';
  const creditLabel = ({
    th:'แหล่งที่มาและสิทธิ์ภาพ',hi:'चित्र स्रोत और लाइसेंस',ar:'مصادر الصور والتراخيص',
    ja: '写真の出典とライセンス · 共有用にトリミング',
    vi: 'Nguồn ảnh và giấy phép · Ảnh được cắt để chia sẻ',
    ko: '사진 출처 및 라이선스 · 공유용으로 자름',
    'zh-hans': '照片来源与授权 · 分享用裁剪',
    en: 'Photo source &amp; license · cropped for sharing',
  })[locale] || '照片來源與授權 · 分享用裁切';
  html = html.replace(/<\/body>/i, `<p style="text-align:center;font-size:12px;padding:12px"><a href="${prefix}/image-credits/#${image.split('/').pop()}">${creditLabel}</a></p></body>`);
  await fs.writeFile(job.file, html);
}
if (!jobs.length) throw new Error('No shareable HTML pages found');
if (prepare) await fs.writeFile(path.join(cacheDir, 'sources.json'), JSON.stringify(Object.fromEntries([...photos].map(([source, url]) => [url.split('/').pop(), source])), null, 2) + '\n');
const credits = JSON.parse(await fs.readFile(path.join(cacheDir, 'credits.json'), 'utf8'));
await fs.mkdir(path.join(root, 'image-credits'), { recursive: true });
const languages = [
  ['zh','zh-Hant','繁體中文','照片來源與授權','照片按原授權調整為 1200 × 630，供社群分享。','原始來源'],
  ['zh-hans','zh-Hans','简体中文','照片来源与授权','照片按原授权调整为 1200 × 630，供社群分享。','原始来源'],
  ['en','en','English','Photo sources and licenses','Photographs are resized and cropped to 1200 × 630 for sharing. Adaptations retain the original photo license.','Original source'],
  ['ko','ko','한국어','사진 출처 및 라이선스','공유용 사진은 원본 라이선스를 유지하며 1200 × 630 크기로 조정하고 자른 것입니다.','원본 출처'],
  ['ja','ja','日本語','写真の出典とライセンス','共有用の画像は元のライセンスを維持し、1200 × 630 に調整してトリミングしています。','出典'],
  ['vi','vi','Tiếng Việt','Nguồn ảnh và giấy phép','Ảnh chia sẻ được điều chỉnh và cắt thành 1200 × 630, giữ nguyên giấy phép gốc.','Nguồn gốc'],
  ['th','th','ไทย','แหล่งที่มาและสิทธิ์ภาพ','ปรับภาพเพื่อแชร์ตามใบอนุญาตเดิม','ต้นฉบับ'],
  ['hi','hi','हिन्दी','चित्र स्रोत और लाइसेंस','साझा करने के लिए चित्र मूल लाइसेंस के अनुसार काटे गए हैं।','स्रोत'],
  ['ar','ar','العربية','مصادر الصور والتراخيص','تم اقتصاص الصور للمشاركة وفق الترخيص الأصلي.','المصدر']
];
for (const [code,lang,,title,note,sourceLabel] of languages) {
  const folder = path.join(root,code==='zh'?'':code,'image-credits');
  await fs.mkdir(folder,{recursive:true});
  const url = id => (id === 'zh' ? '' : '/' + id) + '/image-credits/';
  const alternates = languages.map(([id,tag]) => `<link rel="alternate" hreflang="${tag}" href="${origin}${url(id)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${origin}/image-credits/">`;
  const links = languages.map(([id,tag,label]) => `<a href="${url(id)}" data-language="${id}" lang="${tag}"${code===id?' aria-current="page"':''}>${code==='en' && id==='zh'?'Traditional Chinese':label}</a>`).join('');
  const bar = `<div class="language-bar" translate="no"><div class="language-inner"><nav aria-label="Language">${links}<a lang="my" title="Google Translate" rel="noreferrer" href="https://translate.google.com/translate?sl=zh-TW&amp;tl=my&amp;u=https%3A%2F%2Fglobalednews.com%2Fimage-credits%2F">မြန်မာ ↗</a></nav></div></div>`;
  const page = `<!doctype html><html lang="${lang}"${lang==="ar"?' dir="rtl"':""}><head><meta charset="utf-8">${alternates}<meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><link rel="stylesheet" href="/bilingual.css"><script defer src="/bilingual.js"></script><title>${title}</title></head><body style="font:16px/1.6 sans-serif;max-width:900px;margin:40px auto;padding:16px">${bar}<h1>${title}</h1><p>${note}</p>${Object.entries(credits).map(([file, credit]) => `<section id="${file}"><h2>${file}</h2><p translate="no">${escape(credit.artist || credit.credit || '')}</p><p><a href="${escape(credit.source)}">${sourceLabel}</a> · ${credit.licenseUrl ? `<a href="${escape(credit.licenseUrl)}">${escape(credit.license)}</a>` : escape(credit.license || 'See original article credit')}</p></section>`).join('')}</body></html>`;
  await fs.writeFile(path.join(folder,'index.html'), page);
}
console.log(`Verified ${jobs.length} photo previews from ${photos.size} original images; no text-only cards.`);
