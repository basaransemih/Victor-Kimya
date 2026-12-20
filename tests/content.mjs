import { checkAccess } from './accessibility.mjs';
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
  server: { watch: null, host: '127.0.0.1', port: 5187, strictPort: true },
  plugins: [
    {
      name: 'test',
      configureServer(s) {
        s.middlewares.use((req, res, next) => {
          if (!/^\/(notes|admin|chat|profile|teacher|student|pool)\?/.test(req.url)) return next();
          res.setHeader('Content-Type', 'text/html');
          res.end(
            '<!doctype html><html lang="tr"><title>Victor Kimya</title><link rel="icon" href="data:,"><meta charset="utf-8"><div id="root"></div><script type="module" src="/tests/fixture.tsx"></script>',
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
  p.setDefaultTimeout(22000);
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
  await btn('Ayarlar').click();
  await p.getByLabel('Duyuru metni').fill('Denge notları hazır');
  await p.getByLabel('Duyuruyu ders notlarında göster').check();
  await btn('Ayarları kaydet').click();
  await visible('Ayarlar kaydedildi.');
  await btn('Kullanıcılar').click();
  await p.getByLabel('Rol filtresi').selectOption('teacher');
  await visible('1 kullanıcı gösteriliyor');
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
  for (const changes of [{ role: 'admin' }, { privateField: 'test' }]) {
    assert.equal(
      await p.evaluate((fields) => window.tryPatchProfile(fields), changes),
      'permission-denied',
    );
  }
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
  await btn('Yanıtı kaldır').waitFor();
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
  await go('profile?student');
  const photo = await p.screenshot();
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'profil.png', mimeType: 'image/png', buffer: photo });
  await visible('Önizleme hazır. Değişikliği kaydedin.');
  await btn('Profili kaydet').click();
  await visible('Profil kaydedildi.');
  const readStudent = async () =>
    (await (await fetch(docs + '/users/student', { headers })).json()).fields;
  assert((await readStudent()).photoURL.stringValue.startsWith('data:image/jpeg;base64,'));
  await btn('Fotoğrafı kaldır').click();
  await btn('Profili kaydet').click();
  await visible('Profil kaydedildi.');
  await p.evaluate(() => window.flushWrites());
  assert.equal((await readStudent()).photoSource.stringValue, 'none');
  await go('notes?student');
  await p.getByText('Denge notları hazır').waitFor();
  assert.equal(await p.locator('a[href*="stories/highlights"]').count(), 10);
  assert.equal(
    await p.evaluate(() => window.tryWrite('settings/learning', { announcement: 'unauthorized' })),
    'permission-denied',
  );
  const locked = {
    status: 'cozuluyor',
    lockedBy: 'teacher',
    lockedByName: 'teacher',
    title: 'Soru kontrolü',
    topic: 'TYT Kimya',
    gradeLevel: '12. Sınıf',
    studentName: 'Deniz',
    imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
  };
  assert(
    (
      await fetch(docs + '/questions/demo', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          fields: Object.fromEntries(Object.entries(locked).map(([k, v]) => [k, { stringValue: v }])),
        }),
      })
    ).ok,
  );
  await go('teacher?teacher');
  await btn('Üzerimdekiler').click();
  await visible('Soru kontrolü');
  await btn('Havuza bırak').click();
  await visible('Bu görünümde soru yok.');
  await p.evaluate(() => window.flushWrites());
  assert.equal(
    (await (await fetch(docs + '/questions/demo', { headers })).json()).fields.status.stringValue,
    'bekliyor',
  );
  await btn('Tercihler').click();
  await p.getByLabel('Öncelikli konu').selectOption('TYT Kimya');
  await btn('Tercihleri kaydet').click();
  await visible('Tercihler kaydedildi.');
  await go('teacher?teacher');
  await btn('Tercihler').click();
  assert.equal(await p.getByLabel('Öncelikli konu').inputValue(), 'TYT Kimya');
  await btn('Toplu yükle').click();
  await p.getByLabel('Not dosyaları').setInputFiles([
    { name: 'Birinci.pdf', mimeType: 'application/pdf', buffer: pdf },
    { name: 'İkinci.pdf', mimeType: 'application/pdf', buffer: pdf },
  ]);
  await btn('Kalanları yayımla').click();
  await visible('2 not yayımlandı, 0 dosya başarısız.');
  await fits();
  const questionImage = await p.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 320;
    const c = canvas.getContext('2d');
    c.fillStyle = '#fffcf5';
    c.fillRect(0, 0, 600, 320);
    c.fillStyle = '#0f766e';
    c.font = 'bold 32px Georgia';
    c.fillText('01   Molar derişim', 40, 76);
    c.fillStyle = '#0f2942';
    c.font = '28px Georgia';
    c.fillText('0,2 mol H₂SO₄ içeren 500 mL', 40, 150);
    c.fillText('çözeltinin derişimi kaç mol/L’dir?', 40, 196);
    return canvas.toDataURL();
  });
  const fields = Object.fromEntries(
    Object.entries({
      title: 'H₂SO₄ çözeltisi',
      topic: 'TYT Kimya',
      status: 'bekliyor',
      gradeLevel: '12. Sınıf',
      studentId: 'student',
      studentName: 'Ada',
      imageUrl: questionImage,
    }).map(([key, stringValue]) => [key, { stringValue }]),
  );
  fields.createdAt = { timestampValue: new Date().toISOString() };
  assert(
    (
      await fetch(docs + '/questions/sample', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ fields }),
      })
    ).ok,
  );
  for (const path of ['student', 'pool']) {
    await go(path + '?student');
    await visible('H₂SO₄ çözeltisi');
    await checkAccess(p, path);
    await p.evaluate(() => document.documentElement.classList.add('dark'));
    await checkAccess(p, path + ' koyu');
    await p.evaluate(() => document.documentElement.classList.remove('dark'));
    const box = p.getByRole('searchbox');
    await box.fill('H2SO4');
    await visible('H₂SO₄ çözeltisi');
    await box.fill('NaOH');
    assert.equal(await p.locator('.question-card').count(), 0);
    await box.fill('');
    if (path === 'student') {
      await btn('Soruyu aç').click();
      await p.getByRole('dialog').waitFor();
      await checkAccess(p, 'çözümler');
      await p.keyboard.press('Escape');
      await p.getByRole('dialog').waitFor({ state: 'detached' });
      await btn('Soru sor').click();
      await checkAccess(p, 'soru formu');
      await p.getByLabel('Soru Başlığı').fill('Denge');
      await btn('Formu gizle').click();
    }
    for (const width of [320, 360, 390, 430, 768, 820, 1024, 1280]) {
      await p.setViewportSize({ width, height: 800 });
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
      await p.waitForTimeout(120);
      if (width === 390 || width === 1280)
        await p.screenshot({ path: 'docs/screens/' + path + '-' + width + '.png' });
    }
  }
  const statusButton = () => btn('Durumu değiştir · H₂SO₄ çözeltisi');
  const readQuestion = async () =>
    (await (await fetch(docs + '/questions/sample', { headers })).json()).fields;
  const expectStatus = async (expected) => {
    await p.getByRole('dialog').waitFor({ state: 'detached' });
    await p.evaluate(() => window.flushWrites());
    assert.equal((await readQuestion()).status.stringValue, expected);
  };
  assert.equal(await statusButton().count(), 0);
  assert.equal(
    await p.evaluate(() => window.tryWrite('questions/sample', { status: 'cozuldu' })),
    'permission-denied',
  );
  await p.setViewportSize({ width: 360, height: 800 });
  await go('pool?teacher');
  await statusButton().click();
  await checkAccess(p, 'durum');
  await btn('Soruyu üstlen').click();
  await expectStatus('cozuluyor');
  assert.equal((await readQuestion()).lockedBy.stringValue, 'teacher');
  await go('admin?admin');
  await btn('Sorular').click();
  await statusButton().click();
  await btn('Havuza bırak').click();
  await expectStatus('bekliyor');
  await go('pool?teacher');
  await statusButton().click();
  await p.getByRole('radio', { name: 'Çözüldü' }).check();
  assert(await btn('Çözümü yayımla').isDisabled());
  await p.getByLabel('Yazılı çözüm').fill('0,2 mol / 0,5 L = 0,4 mol/L');
  await p.screenshot({ path: 'docs/screens/durum.png' });
  await btn('Çözümü yayımla').click();
  await expectStatus('cozuldu');
  await go('student?student');
  await btn('Çözümü İncele').click();
  await visible('0,2 mol / 0,5 L = 0,4 mol/L');
  await p.keyboard.press('Escape');
  await go('teacher?teacher');
  await btn('Çözümlerim').click();
  await statusButton().click();
  await btn('Yeniden aç').click();
  await expectStatus('bekliyor');
  assert.equal((await readQuestion()).solutionNote.stringValue, '0,2 mol / 0,5 L = 0,4 mol/L');
  await go('pool?admin');
  await statusButton().waitFor();
  await btn('Liste').click();
  await btn('Önce en yeni').click();
  await statusButton().waitFor();
  await fits();
  await p.screenshot({ path: 'docs/screens/havuz-liste.png' });
  await statusButton().click();
  await p.getByRole('radio', { name: 'Çözüldü' }).check();
  await p.getByLabel('Yazılı çözüm').fill('C = n / V = 0,4 M');
  await btn('Çözümü yayımla').click();
  await expectStatus('cozuldu');
  assert.equal((await readQuestion()).solvedBy.stringValue, 'admin');
  assert.deepEqual(errors, []);
  console.log('PDF, tablo, izinler, sohbet ve yönetim testleri geçti.');
} catch (e) {
  console.error((await browser.contexts()[0].pages()[0].locator('body').innerText()).slice(-650));
  throw e;
} finally {
  await browser.close();
  await server.close();
}
