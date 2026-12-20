import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import path from 'node:path';
import assert from 'node:assert/strict';

const base =
  'http://127.0.0.1:8080/emulator/v1/projects/demo-victor-kimya/databases/(default)/documents';
const docs = 'http://127.0.0.1:8080/v1/projects/demo-victor-kimya/databases/(default)/documents';
const headers = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
assert((await fetch(base, { method: 'DELETE', headers })).ok);
for (const role of ['admin', 'teacher', 'student']) {
  const fields = {
    role: { stringValue: role },
    displayName: { stringValue: role },
    uid: { stringValue: role },
    isBanned: { booleanValue: false },
    createdAt: { timestampValue: new Date().toISOString() },
  };
  assert(
    (
      await fetch(docs + '/users/' + role, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ fields }),
      })
    ).ok,
  );
}
const fixture = path.resolve('tests/fixture.tsx');
const server = await createServer({
  configFile: false,
  optimizeDeps: { entries: ['tests/fixture.tsx'], include: ['pdfjs-dist/legacy/build/pdf.mjs'] },
  resolve: {
    alias: {
      '@/contexts/AuthContext': fixture,
      '@/contexts/ThemeContext': fixture,
      '@/config/firebase': fixture,
      '@': path.resolve('src'),
    },
  },
  server: { host: '127.0.0.1', port: 5187, strictPort: true },
  plugins: [
    {
      name: 'test',
      configureServer(s) {
        s.middlewares.use((req, res, next) => {
          if (!/^\/(notes|admin|chat)\?/.test(req.url)) return next();
          res.setHeader('Content-Type', 'text/html');
          res.end(
            '<link rel="icon" href="data:,"><meta charset="utf-8"><div id="root"></div><script type="module" src="/tests/fixture.tsx"></script>',
          );
        });
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 800 }, hasTouch: true });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on('pageerror', (err) => {
    console.log(err.message);
    errors.push(err.message);
  });
  p.on('console', (msg) => {
    if (msg.type() === 'error') console.log(msg.text().slice(0, 170));
  });
  p.on('dialog', (d) => d.accept());
  const go = async (path) => {
    // Firestore updates the local snapshot before the emulator acknowledges the write.
    await p.evaluate(() => window.flushWrites?.());
    await p.goto('http://127.0.0.1:5187/' + path);
    await p.getByRole('main').first().waitFor();
  };
  const btn = (name) => p.getByRole('button', { name, exact: true });
  const visible = async (text) => p.getByText(text, { exact: true }).first().waitFor();
  const fits = async () =>
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 360);
  await p.setContent('<h1>Kimyasal denge</h1><div style="break-before:page">2. sayfa</div>');
  const pdf = await p.pdf();
  await go('admin?admin');
  await btn('Kimya tabloları').click();
  await btn('Tablo ekle').click();
  await btn('İyonlar').click();
  await p.locator('input[type=text]').fill('İyon listesi');
  await btn('Tabloyu paylaş').click();
  await visible('İyon listesi');
  await fits();
  await btn('Kanallar').click();
  await btn('+ Kanal ekle').click();
  await p.getByLabel('Kanal adı').fill('Deneyler');
  await btn('Kaydet').click();
  await btn('Kaydet').waitFor({ state: 'detached' });
  await visible('Deneyler');
  await go('notes?teacher');
  await btn('Not paylaş').click();
  const upload = (buffer) =>
    p
      .locator('input[type=file]')
      .setInputFiles({ name: 'Denge.pdf', mimeType: 'application/pdf', buffer });
  await p.locator('input[type=text]').fill('Denge PDF');
  await upload(Buffer.from('not-a-pdf'));
  await btn('Ders Notunu Öğrencilerle Paylaş').click();
  await visible('Geçerli bir PDF dosyası seçin.');
  await upload(Buffer.concat([pdf, Buffer.alloc(5242880 - pdf.length, 32)]));
  await btn('Ders Notunu Öğrencilerle Paylaş').click();
  await visible('Denge PDF');
  await go('notes?student');
  assert.equal(await btn('Not paylaş').count(), 0);
  for (const target of ['chatChannels/forbidden', 'lectureNotes/forbidden']) {
    assert.equal(
      await p.evaluate((path) => window.tryWrite(path, { name: 'test' }), target),
      'permission-denied',
    );
  }
  await btn('Tablolar').click();
  await p.getByText('İyon listesi', { exact: true }).click();
  await p.getByLabel('Tabloda ara').fill('Sülfat');
  await visible('Sülfat');
  assert.equal(await p.locator('tbody tr').count(), 1);
  await btn('Notlara dön').click();
  await btn('PDF').click();
  await p.getByText('Denge PDF', { exact: true }).click();
  await visible('Sayfa 1 / 2');
  await btn('İleri').click();
  await btn('PDF sayfası 2 görselini büyüt').click();
  await btn('Görseli kapat').click();
  await fits();
  const notes = await (await fetch(docs + '/lectureNotes', { headers })).json();
  const pdfPath = notes.documents
    .find((d) => d.fields.pdf)
    .name.split('/')
    .pop();
  const parts = async () =>
    (
      (
        await (
          await fetch(docs + '/lectureNotes/' + pdfPath + '/pdfParts?mask.fieldPaths=none', { headers })
        ).json()
      ).documents || []
    ).length;
  assert.equal(await parts(), 7);
  await go('notes?teacher');
  await btn('Denge PDF notunu sil').click();
  await p.getByText('Denge PDF', { exact: true }).waitFor({ state: 'detached' });
  for (let i = 0; i < 20 && (await parts()); i++) await p.waitForTimeout(100);
  assert.equal(await parts(), 0);
  await go('chat?student');
  await btn('Deneyler').click();
  const send = async (text) => {
    await p.getByLabel('Mesaj yaz').fill(text);
    await btn('Gönder').click();
    await p.locator('article p').filter({ hasText: text }).first().waitFor();
  };
  await send('H₂SO₄ nedir?');
  await btn('Yanıtla').click();
  await send('Sülfürik asit');
  await p.locator('blockquote').waitFor();
  await p.locator('textarea').fill('Taslağım');
  await btn('tyt-kimya').click();
  assert.equal(await p.locator('textarea').inputValue(), '');
  await btn('Deneyler').click();
  assert.equal(await p.locator('textarea').inputValue(), 'Taslağım');
  await p.locator('blockquote').waitFor();
  await btn('Mesaj ara').click();
  await p.getByLabel('Mesaj ara').fill('sülfürik');
  assert.equal(await p.locator('article').count(), 1);
  await fits();
  await go('admin?admin');
  await btn('Kanallar').click();
  await p.locator('.vk-card').filter({ hasText: 'Deneyler' }).getByText('Kilitle').click();
  await visible('Genel Kimya · Kilitli');
  await go('chat?student');
  await btn('Deneyler').click();
  await visible('Bu kanal yalnızca okunabilir.');
  const denied = await p.evaluate(() =>
    window.tryWrite('chatChannels/deneyler/messages/try', {
      senderId: 'student',
      senderName: 'student',
      senderRole: 'student',
      text: 'test',
      isDeleted: false,
      imageUrl: null,
      createdAt: new Date(),
    }),
  );
  assert.equal(denied, 'permission-denied');
  const writes = Array.from({ length: 105 }, (_, i) => ({
    update: {
      name:
        'projects/demo-victor-kimya/databases/(default)/documents/chatChannels/tyt-kimya/messages/seed' +
        i,
      fields: {
        senderName: { stringValue: 'Deniz' },
        senderId: { stringValue: 'user' },
        senderRole: { stringValue: 'student' },
        text: { stringValue: 'Mesaj ' + i },
        createdAt: { timestampValue: new Date(1700000000000 + i * 1000).toISOString() },
      },
    },
  }));
  assert(
    (await fetch(docs + ':commit', { method: 'POST', headers, body: JSON.stringify({ writes }) })).ok,
  );
  await btn('tyt-kimya').click();
  await visible('Mesaj 104');
  assert.equal(await p.locator('article').count(), 50);
  await btn('Önceki mesajlar').click();
  await visible('Mesaj 5');
  await btn('Önceki mesajlar').click();
  await visible('Mesaj 0');
  assert.equal(await p.locator('article').count(), 105);
  assert.deepEqual(errors, []);
  console.log('PDF, tablo, izinler, sohbet ve yönetim testleri geçti.');
} catch (e) {
  console.error((await browser.contexts()[0].pages()[0].locator('body').innerText()).slice(-650));
  throw e;
} finally {
  await browser.close();
  await server.close();
}
