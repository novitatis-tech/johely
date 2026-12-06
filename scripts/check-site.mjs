import { readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
const stripScripts = (html) => html.replace(/<script\b[\s\S]*?<\/script>/g, '');
const root = new URL('../dist/', import.meta.url);
for (const file of ['index.html', 'en/index.html']) {
  const url = new URL(file, root);
  const html = await readFile(url, 'utf8');
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${file}: one main heading`);
  const data = JSON.parse(html.match(/<script id="adat" type="application\/json">(.*?)<\/script>/s)[1]);
  assert.equal(data.index, 64);
  assert.equal(data.alindexek.length, 8);
  assert.equal(data.jarasok.filter(d => d.valid).length, 7);
  assert.equal(Object.values(data.csoportN).reduce((a, b) => a + b, 0), data.valaszok);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size, `${file}: no duplicate IDs`);
  for (const [, attr] of stripScripts(html).matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(?:https?:|data:|mailto:|tel:|\/\/)/.test(attr)) continue;
    if (attr.startsWith('#')) {
      if (attr.length > 1) assert(ids.includes(attr.slice(1)), `${file}: unresolved ${attr}`);
      continue;
    }
    await access(new URL(attr.split(/[?#]/)[0], url));
  }
  console.log(`${file}: data, IDs, anchors and local assets OK`);
}
for (const pdf of ['docs/balaton-jo-hely-index-2026.pdf', 'docs/balaton-jo-hely-index-2026-vezetoi-osszefoglalo.pdf']) await access(new URL(pdf, root));
{
  const html = await readFile(new URL('index.html', root), 'utf8');
  const files = [...html.matchAll(/docs\/jarasok\/([\w.-]+\.pdf)/g)].map(m => m[1]);
  assert.equal(new Set(files).size, 7, 'seven district summaries linked');
  for (const f of new Set(files)) await access(new URL('docs/jarasok/' + f, root));
  console.log('Documents OK: study, executive summary and seven district summaries.');
}
for (const privatePath of ['reference/', 'scripts/', '.git/']) {
  let present = false;
  try { await access(new URL(privatePath, root)); present = true; } catch {}
  assert(!present, `${privatePath} must not be published`);
}
for (const page of ['megjelenesek/index.html', 'en/appearances/index.html', 'adatkezeles/index.html', 'en/privacy/index.html', 'ertesites/index.html', 'en/notify/index.html']) {
  const html = await readFile(new URL(page, root), 'utf8');
  for (const [, attr] of stripScripts(html).matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(?:https?:|data:|mailto:|tel:|#|\/\/)/.test(attr)) continue;
    await access(new URL(attr.split(/[?#]/)[0], new URL(page, root)));
  }
  console.log(`${page}: local links OK`);
}
console.log('Publishing boundary OK: reference materials and source code excluded.');
// Research pages must remain crawlable without JavaScript and agree with the published data.
const researchPages = JSON.parse(await readFile(new URL('../scripts/research-pages.json', root), 'utf8'));
const mainData = JSON.parse((await readFile(new URL('index.html',root),'utf8')).match(/<script id="adat" type="application\/json">(.*?)<\/script>/s)[1]);
const canonicalURLs = new Set();
const sitemap = await readFile(new URL('sitemap.xml',root),'utf8');
for(const page of researchPages){
 const url=new URL(page,root), html=await readFile(url,'utf8'), visible=stripScripts(html);
 assert.equal((html.match(/<h1\b/g)||[]).length,1,`${page}: one h1`);
 const canonical=html.match(/rel="canonical" href="([^"]+)"/)[1];
 assert(!canonicalURLs.has(canonical),`${page}: unique canonical`);canonicalURLs.add(canonical);
 assert(sitemap.includes(`<loc>${canonical}</loc>`),`${page}: in sitemap`);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length,`${page}: unique IDs`);
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
 assert.equal(schema['@graph'][0].url,canonical);
 for(const [,attr] of visible.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(/^(?:https?:|data:|mailto:|tel:|\/\/)/.test(attr))continue;
  const target=new URL(attr,url);await access(new URL(target.pathname,'file:'));
  if(target.hash && target.pathname.endsWith('.html')) {
   const targetHTML=await readFile(new URL(target.pathname,'file:'),'utf8');
   assert(targetHTML.includes(`id="${target.hash.slice(1)}"`),`${page}: broken anchor ${attr}`);
  }
 }
 const opposite=html.match(/rel="alternate" hreflang="(?:hu|en)" href="([^"]+)"/g);
 assert.equal(opposite.length,2,`${page}: language alternatives`);
 const districtPDF=visible.match(/balaton-jo-hely-index-2026-([a-z]+)\.pdf/);
 if(districtPDF){
  const slugs=['keszthely','balatonfured','fonyod','veszprem','balatonalmadi','siofok','tapolca'];
  const d=mainData.jarasok.filter(j=>j.valid)[slugs.indexOf(districtPDF[1])];
  const f=n=>n.toFixed(1).replace('.',page.startsWith('en/')?'.':',');
  assert(visible.includes(f(d.ertek)),`${page}: index matches source`);
  for(const n of Object.values(d.alindexek))assert(visible.includes(`<td>${f(n)}</td>`),`${page}: sub-index matches`);
  for(const n of Object.values(d.n))assert(visible.includes(`<td>${n}</td>`),`${page}: sample matches`);
  if(d.n['lakossági']<15)assert(visible.includes(page.startsWith('en/')?'resident sample is below':'lakossági minta nem éri'),`${page}: excluded group caveat`);
 }
}
assert.equal(researchPages.length,20);
assert((await readFile(new URL('robots.txt',root),'utf8')).includes('Sitemap: https://balatonjohelyindex.hu/sitemap.xml'));
console.log('Research: 20 static pages, links, source values, exclusions, structured data and sitemap OK.');
