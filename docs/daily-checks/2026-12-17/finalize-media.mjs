import fs from 'node:fs';
import sharp from 'sharp';
const base='public/images/daily/2026-12-17';
// Preserve the original photographic pixels; the generated design supplies typography only.
const jobs=[['news','public/images/daily/2026-11-04/au.jpg',792,'cover'],['diy',base+'/diy.jpg',819,'contain'],['taiwan',base+'/taiwan.jpg',800,'cover']];
for(const [id,photo,h,fit] of jobs){
 const file=base+'/'+id+'-card.png', design=await sharp(file).metadata();
 const actual=await sharp(fs.readFileSync(photo)).rotate().resize(design.width,h,{fit,background:'#06152d'}).png().toBuffer();
 const output=await sharp(file).composite([{input:actual,left:0,top:0}]).png().toBuffer();
 fs.writeFileSync(file,output);
 await sharp(output).resize({width:360}).jpeg({quality:90}).toFile(`docs/daily-checks/2026-12-17/${id}-mobile-preview.jpg`);
}
for(const name of ['uk','densys','sarena','taiwan']){const file=base+'/'+name+'.jpg';const b=await sharp(fs.readFileSync(file)).rotate().resize({width:1800,withoutEnlargement:true}).jpeg({quality:90}).toBuffer();fs.writeFileSync(file,b);}
await sharp(base+'/uk.jpg').resize({width:600}).jpeg().toFile('docs/daily-checks/2026-12-17/uk-photo-preview.jpg');
const news=JSON.parse(fs.readFileSync('docs/daily-checks/2026-12-17/news-content.json','utf8'));
const awards=JSON.parse(fs.readFileSync('docs/daily-checks/2026-12-17/scholarship-content.json','utf8'));
const rows=[...news.map((a,i)=>({id:['news','us','uk'][i],author:a.imageCredit,license:a.imageLicense,url:a.imageSource})),...awards.map(a=>({id:a.image,author:a.imageCredit,license:a.imageLicense,url:a.imageSource})),{id:'diy',author:'Anders Sandberg',license:'CC BY 2.0',url:'https://commons.wikimedia.org/wiki/File:University_of_Oxford_Botanic_Garden_main_gateway,_Oxford,_England_01.jpg'},{id:'taiwan',author:'T Gordon Cheng',license:'CC BY-SA 4.0',url:'https://commons.wikimedia.org/wiki/File:NTHU_Learning_Resource_Center_(%E6%97%BA%E5%AE%8F%E9%A4%A8)_2019-11-22.jpg'}];
const license=l=>l.includes('CC0')?'https://creativecommons.org/publicdomain/zero/1.0/':l.includes('BY-SA')?'https://creativecommons.org/licenses/by-sa/'+l.match(/[234]\.\d/)[0]+'/':l.includes('CC BY')?'https://creativecommons.org/licenses/by/2.0/':null;
fs.writeFileSync(base+'/credits.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>17 December 2026 photo credits</title><h1>Photograph sources and licences</h1>'+rows.map(x=>`<section id="${x.id}"><h2>${x.id}</h2><p>${x.author}. <a href="${x.url}">Original photograph and metadata</a>. ${license(x.license)?`<a href="${license(x.license)}">${x.license}</a>`:x.license}. Resizing, cropping, and headline layout adaptations, where used, retain the indicated licence. Final photo panels use the original photographs, not generated architecture. Design typography was prepared with imagegen. Photographs identify a building or location, not the reported event.</p></section>`).join('')+'</html>');
fs.writeFileSync('docs/daily-checks/2026-12-17/media-production.json',JSON.stringify({date:'2026-12-17',method:'imagegen title layouts with deterministic embedding of original licensed photographs; generated photo areas discarded',photos:rows,review:'Final 360px previews require visual review before publication.'},null,2)+'\n');
console.log('Original-photo cards and credits saved');
