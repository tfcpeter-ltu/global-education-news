import fs from 'node:fs/promises';
import sharp from 'sharp';
const dir='public/images/daily/2026-12-13';
for(const name of ['diy','taiwan']){
 const p=`${dir}/${name}.jpg`; const source=await fs.readFile(p);
 await sharp(source).rotate().resize({width:1800,withoutEnlargement:true}).jpeg({quality:87}).toFile(p);
}
const tiles=[];
for(const [i,name] of ['bonn','m3ep','globe','imesc','diy','taiwan'].entries()) tiles.push({input:await sharp(`${dir}/${name}.jpg`).resize(540,350,{fit:'inside'}).extend({top:0,bottom:0,left:0,right:0}).toBuffer(),left:(i%2)*540,top:Math.floor(i/2)*350});
await sharp({create:{width:1080,height:1050,channels:3,background:'#fff'}}).composite(tiles).jpeg().toFile('docs/daily-checks/2026-12-13/photo-review.jpg');
