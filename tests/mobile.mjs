import { checkAccess } from './accessibility.mjs';
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const before = process.argv.includes('--before');
const out = 'docs/screens';
fs.mkdirSync(out, { recursive: true });
const css = fs.readdirSync('dist/assets').find((x) => x.endsWith('.css'));
const result = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: 'tsx',
    contents: `
    import React from 'react'
    import {createRoot} from 'react-dom/client'
    import {BrowserRouter} from 'react-router-dom'
    import {Navbar} from './src/components/common/Navbar'
    import {LectureNotesPage} from './src/pages/LectureNotesPage'
    import {SolutionCanvas} from './src/components/teacher/SolutionCanvas'
    window.draw=()=>{const el=document.createElement('div');document.body.prepend(el);createRoot(el).render(<SolutionCanvas questionImageUrl={window.rows[0].imageUrl} questionTitle="Denge" />)}
    createRoot(document.querySelector('#root')).render(<BrowserRouter><Navbar/><LectureNotesPage/></BrowserRouter>)
  `,
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'fixtures',
      setup(b) {
        b.onResolve({ filter: /pdfjs-dist/ }, () => ({ path: 'pdf', namespace: 'pdf' }));
        b.onLoad({ filter: /.*/, namespace: 'pdf' }, () => ({
          contents: 'export default "";export const GlobalWorkerOptions={},getDocument=()=>{}',
        }));
        b.onResolve({ filter: /^(@\/(contexts|config\/firebase)|firebase\/firestore)/ }, (a) => ({
          path: 'fixture',
          namespace: 'mock',
        }));
        b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({
          contents: `
      export const useAuth=()=>({appUser:{displayName:'Deniz',uid:'1'},role:location.search.slice(1)}),
        useTheme=()=>({theme:'light',toggleTheme:()=>document.documentElement.classList.toggle('dark')}),
        Bytes={},writeBatch=()=>{},getDoc=()=>{},db={},collection=(_,name)=>name,doc=(_,name,id)=>({id}),limit=n=>({n}),where=(_,op,topic)=>({topic}),
        query=(base,...args)=>Object.assign({base},...args),orderBy=()=>({}),documentId=()=>'',startAfter=d=>({after:d.id}),
        deleteDoc=()=>{},setDoc=()=>{},serverTimestamp=()=>{},updateDoc=()=>{}
      const canvas=document.createElement('canvas')
      canvas.width=740;canvas.height=940
      const c=canvas.getContext('2d')
      c.fillStyle='#fffcf5';c.fillRect(0,0,740,940)
      for(let i=100;i<940;i+=50){c.fillStyle='#d3e1ea';c.fillRect(0,i,740,2)}
      const lines=['01    Kimyasal Denge','N₂ + 3H₂   ⇌   2NH₃','Kc = [NH₃]² / ([N₂] · [H₂]³)','Denge anında','v(ileri) = v(geri)','Derişimler sabittir.','Basınç artarsa','Denge, gaz mol sayısı az','olan tarafa kayar.']
      lines.forEach((t,i)=>{c.font=i%3?'34px Georgia':'bold 38px Georgia';c.fillStyle=i%3?'#183e66':'#08766b';c.fillText(t,52,84+i*100)})
      const imageUrl=canvas.toDataURL()
      const titles=['Kimyasal Denge','Asitler ve Bazlar','Mol Kavramı','Tepkime Hızı','Karışımlar']
      window.rows=Array.from({length:35},(_,i)=>({id:String(i+1),title:titles[i]||'Not '+(i+1),authorName:'Ece Yılmaz',authorId:'1',topic:i===2?'TYT Kimya':'AYT Kimya',gradeLevel:'12. Sınıf',content:i===1?'Asit ve bazların özellikleri, pH ölçeği ve nötrleşme tepkimeleri.':'Dengeye ulaşan bir sistemde ileri ve geri tepkime hızları eşittir.',imageUrl:i===1?null:imageUrl}))
      const listeners=new Set()
      window.refresh=()=>[...listeners].forEach(fn=>fn())
      function snap(q){
        let rows=window.rows.filter(r=>!q.topic||q.topic===r.topic)
        if(q.after) rows=rows.slice(rows.findIndex(r=>r.id===q.after)+1)
        const docs=rows.slice(0,q.n).map(r=>({id:r.id,data:()=>r}))
        return {docs,size:docs.length,metadata:{fromCache:false},exists:()=>rows.some(r=>r.id===q.id)}
      }
      export const getDocs=async q=>snap(q)
      export function onSnapshot(q,options,cb,err){
        if(q.id==='learning'){options({data:()=>({})});return}
        if(q==='notifications'||q.base==='notifications')return
        const emit=()=>window.rejectNotes?err(new Error('test')):cb(snap(q))
        listeners.add(emit);emit()
        return ()=>listeners.delete(emit)
      }
    `,
        }));
      },
    },
  ],
});
const browser = await chromium.launch({
  channel: process.platform === 'win32' ? 'msedge' : 'chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
page.setDefaultTimeout(3500);
const errors = [];
page.on('pageerror', (e) => {
  console.error(e);
  errors.push(e.message);
});
await page.route('http://localhost/**', (route) =>
  route.fulfill({
    contentType: 'text/html',
    body:
      '<!doctype html><html lang="tr"><title>Victor Kimya</title><meta charset="utf-8"><style>' +
      fs
        .readFileSync('dist/assets/' + css, 'utf8')
        .replace(
          /\/assets\/(inter-latin[^)]+woff2)/g,
          (_, file) =>
            'data:font/woff2;base64,' + fs.readFileSync('dist/assets/' + file).toString('base64'),
        ) +
      '</style><div id="root" class="vk-layout min-h-screen bg-[#F6F7F9] dark:bg-[#0B1120] pb-24 dark:text-white"></div>',
  }),
);
async function open(role = 'student') {
  await page.goto('http://localhost/notes?' + role);
  await page.addScriptTag({ content: result.outputFiles[0].text });
  await page.locator('article').first().waitFor();
}
async function shot(name) {
  await page.waitForTimeout(260);
  await page.screenshot({ path: out + '/' + (before ? 'once' : 'sonra') + '-' + name + '.png' });
}
await open();
if (before) {
  await shot('liste');
  await page.getByText('Oku', { exact: true }).first().click();
  await shot('not');
  await browser.close();
  process.exit(0);
}

const button = (name) => page.getByRole('button', { name, exact: true });
const card = (i) => page.locator('article .vk-open').nth(i - 1);
const title = () => page.locator('dialog h2').innerText();
const zoom = () => button('Not görselini büyüt').click();
const expectZoom = async (value) => assert.equal(await page.locator('output').innerText(), '%' + value);
const touch = await page.context().newCDPSession(page);
async function drag(x, y, dx, dy) {
  for (let i = 0; i <= 6; i++)
    await touch.send('Input.dispatchTouchEvent', {
      type: i ? 'touchMove' : 'touchStart',
      touchPoints: [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }],
    });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(100);
}
await shot('liste');
await checkAccess(page, 'notlar');
await page.evaluate(() => document.documentElement.classList.add('dark'));
await checkAccess(page, 'notlar koyu');
await page.evaluate(() => document.documentElement.classList.remove('dark'));
await button('Profil').click();
await page.keyboard.press('Escape');
assert(await button('Profil').evaluate((el) => el === document.activeElement));
const lookup = page.getByRole('searchbox');
await lookup.fill('KARIŞIMLAR');
assert.equal(await page.locator('article').count(), 1);
await card(1).click();
assert.equal(await title(), 'Karışımlar');
await page.keyboard.press('Escape');
await page.locator('dialog').waitFor({ state: 'detached' });
assert.equal(await lookup.inputValue(), 'KARIŞIMLAR');
await lookup.fill('');
await card(1).click();
await shot('not');
await checkAccess(page, 'okuyucu');
const reading = button('Büyük yazı ve geniş satır aralığı');
await reading.click();
assert.equal(await reading.getAttribute('aria-pressed'), 'true');
await reading.click();
await zoom();
await shot('gorsel');
await drag(380, 320, -170, 0);
assert.equal(await title(), 'Kimyasal Denge');
await page.touchscreen.tap(190, 420);
await page.waitForTimeout(400);
assert.equal(
  await button('Görseli kapat').evaluate((el) => getComputedStyle(el.parentNode).opacity),
  '0',
);
await page.touchscreen.tap(190, 420);
await page.waitForTimeout(400);
for (const [type, xs] of [
  ['touchStart', [145, 245]],
  ['touchMove', [75, 315]],
  ['touchEnd', []],
]) {
  await touch.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: xs.map((x, id) => ({ id, x, y: 390 })),
  });
}
await page.waitForTimeout(120);
assert((await page.locator('output').innerText()).slice(1) > 150);
await page.setViewportSize({ width: 844, height: 390 });
await page.setViewportSize({ width: 390, height: 844 });
await button('Sığdır').click();
await page.touchscreen.tap(185, 400);
await page.touchscreen.tap(185, 400);
await expectZoom(250);
await button('Yakınlaştır').click();
await expectZoom(300);
await shot('yakin');
await drag(100, 350, 145, 0);
await expectZoom(300);
assert.equal(await title(), 'Kimyasal Denge');
await button('Sığdır').click();
await expectZoom(100);
await drag(300, 340, -140, 0);
await page.locator('dialog[aria-label="Görsel"]').waitFor({ state: 'detached' });
assert.equal(await title(), 'Asitler ve Bazlar');
await drag(260, 350, -120, 150);
assert.equal(await title(), 'Asitler ve Bazlar');
await drag(260, 350, -2, 150);
assert.equal(await title(), 'Asitler ve Bazlar');
await drag(260, 350, -140, 0);
assert.equal(await title(), 'Mol Kavramı');
await zoom();
await page.keyboard.press('Escape');
await page.locator('dialog[aria-label="Görsel"]').waitFor({ state: 'detached' });
await page.keyboard.press('ArrowRight');
assert.equal(await title(), 'Tepkime Hızı');
await page.goBack();
await page.locator('dialog').waitFor({ state: 'detached' });
assert(await card(1).evaluate((n) => n === document.activeElement));
await card(29).click();
for (const i of [30, 31, 30]) {
  await button(i === 30 && (await title()) === 'Not 31' ? 'Önceki' : 'Sonraki').click();
  assert.equal(await title(), 'Not ' + i);
}
await page.evaluate(() => {
  window.rows.unshift({ ...window.rows[0], id: '0' });
  window.refresh();
});
assert.equal(await title(), 'Not 30');
await page.evaluate(() => {
  window.rows = window.rows.filter((r) => r.id !== '30');
  window.refresh();
});
await page.getByRole('heading', { name: 'Not 31', exact: true }).waitFor();
await button('Notlara dön').click();
await page.locator('dialog').waitFor({ state: 'detached' });
await page.locator('select').selectOption('TYT Kimya');
await card(1).click();
assert(await button('Sonraki').isDisabled());
assert(await button('Önceki').isDisabled());
await button('Notlara dön').click();
await page.context().setOffline(true);
await page.getByText(/Çevrimdışı/).waitFor();
await page.context().setOffline(false);
await page.evaluate(() => {
  window.rejectNotes = true;
  window.refresh();
});
await page.getByRole('alert').waitFor();
await page.evaluate(() => {
  window.rejectNotes = false;
});
await button('Tekrar dene').click();
await page.getByRole('alert').waitFor({ state: 'detached' });
await page.locator('select').selectOption('Organik Kimya');
await page.getByText(/henüz ders notu yok/).waitFor();
await page.evaluate(() => window.draw());
const canvas = page.locator('canvas');
await canvas.scrollIntoViewIfNeeded();
const rect = await canvas.boundingBox();
await drag(rect.x + 20, rect.y + 40, 100, 50);
assert(await page.getByTitle('Geri Al', { exact: true }).isEnabled());
await page.getByTitle('Geri Al', { exact: true }).click();
assert(await page.getByTitle('Geri Al', { exact: true }).isDisabled());
for (const role of ['student', 'teacher', 'admin']) {
  await open(role);
  await page.evaluate(() => {
    window.rows[0].title = 'Çözünürlük'.repeat(14);
    window.refresh();
  });
  for (const width of [320, 360, 390, 430, 768, 820, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const info = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      small: [...document.querySelectorAll('button,a,select')]
        .filter((n) => n.offsetWidth && Math.min(n.offsetHeight, n.offsetWidth) < 48)
        .map((n) => n.outerHTML.slice(0, 90)),
    }));
    assert.equal(info.scroll, width, role + ' ' + width);
    assert.deepEqual(info.small, []);
    await button('Profil').click();
    await button('Temayı değiştir').click();
    await button('Profil').click();
    if (width === 320 && role === 'admin') {
      await button('Bildirimler').click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await button('Bildirimler').click();
    }
    await card(1).click();
    if (width === 360) assert.equal(await page.locator('.vk-sheet').evaluate((b) => b.offsetWidth), 336);
    assert.equal(await page.locator('dialog').evaluate((d) => d.scrollWidth), width);
    await button('Notlara dön').click();
    await page.locator('dialog').waitFor({ state: 'detached' });
  }
}
assert.deepEqual(errors, []);
await browser.close();
console.log('Mobil okuyucu ve 24 rol/ekran kontrolü başarılı.');
