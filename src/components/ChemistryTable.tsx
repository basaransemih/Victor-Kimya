import { useState } from 'react';

const templates = [
  { name: 'Boş tablo', text: '\t\n\t' },
  {
    name: 'Elementler',
    text: 'Atom numarası\tSembol\tElement\tGrup\n1\tH\tHidrojen\t1\n2\tHe\tHelyum\t18\n3\tLi\tLityum\t1',
  },
  {
    name: 'Asit ve bazlar',
    text: 'Formül\tAdı\tTürü\nHCl\tHidroklorik asit\tKuvvetli asit\nNaOH\tSodyum hidroksit\tKuvvetli baz\nCH₃COOH\tAsetik asit\tZayıf asit',
  },
  { name: 'İyonlar', text: 'İyon\tAdı\tYük\nNH₄⁺\tAmonyum\t+1\nSO₄²⁻\tSülfat\t−2\nNO₃⁻\tNitrat\t−1' },
];
export function parseTable(value: string) {
  return value
    .replace(/\r/g, '')
    .split('\n')
    .map((row) => row.split('\t'));
}
export function checkTable(value: string) {
  const [header, ...rows] = parseTable(value);
  if (
    value.length > 30000 ||
    header.length < 2 ||
    header.length > 12 ||
    !rows.length ||
    rows.length > 150 ||
    header.some((cell) => !cell.trim()) ||
    rows.some((row) => row.length !== header.length || row.every((c) => !c.trim()))
  )
    throw Error(
      'Başlıkları doldurun. Tablo 2–12 sütun, 1–150 veri satırı ve en fazla 30.000 karakter içermeli. Boş satırları kaldırın.',
    );
}
export function ChemistryTable({ value }: { value: string }) {
  const [term, search] = useState('');
  const [header, ...rows] = parseTable(value);
  const filtered = rows.filter((r) =>
    r.join(' ').toLocaleLowerCase('tr').includes(term.toLocaleLowerCase('tr')),
  );
  return (
    <section className="mx-4 space-y-2">
      <input
        className="vk-field"
        placeholder="Tabloda ara…"
        aria-label="Tabloda ara"
        value={term}
        onChange={(e) => search(e.target.value)}
      />
      <div className="overflow-auto rounded-xl" onPointerDown={(e) => e.stopPropagation()}>
        <table className="vk-grid">
          <thead>
            <tr>
              {header.map((c, i) => (
                <th scope="col" key={i}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => (
              <tr key={i}>
                {row.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && <p>Eşleşen satır yok.</p>}
    </section>
  );
}
export function TableEditor({ value, change }: { value: string; change: (value: string) => void }) {
  const rows = parseTable(value || templates[0].text);
  const set = (grid: string[][]) => change(grid.map((r) => r.join('\t')).join('\n'));
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="font-bold">Kimya tablosu</legend>
      <p className="vk-meta">
        İlk satır sütun başlıklarıdır. Excel veya E-Tablolar’dan kopyaladığınız hücreleri doğrudan
        yapıştırabilirsiniz.
      </p>
      <div className="flex gap-2 flex-wrap">
        {templates.map((t) => (
          <button
            type="button"
            key={t.name}
            className="px-3 rounded-xl bg-teal-600/10 vk-accent"
            onClick={() => {
              if (!value.trim() || confirm('Geçerli tablo şablonla değiştirilsin mi?')) change(t.text);
            }}
          >
            {t.name}
          </button>
        ))}
      </div>
      <div className="overflow-auto max-h-80">
        <table className="vk-grid">
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j}>
                    <input
                      aria-label={`Satır ${i + 1} sütun ${j + 1}`}
                      className="vk-field min-w-[130px]"
                      placeholder={i ? 'Değer' : 'Başlık'}
                      value={cell}
                      onChange={(e) => {
                        rows[i][j] = e.target.value;
                        set(rows);
                      }}
                      onPaste={(e) => {
                        const v = e.clipboardData
                          .getData('text/plain')
                          .replace(/\r/g, '')
                          .replace(/\n+$/, '');
                        if (!/[\n\t]/.test(v)) return;
                        e.preventDefault();
                        const pasted = parseTable(v);
                        const width = Math.max(rows[0].length, ...pasted.map((r) => j + r.length));
                        if (width > 12 || i + pasted.length > 151 || v.length > 30000) {
                          alert(
                            'En fazla 12 sütun, başlık dahil 151 satır ve 30.000 karakter kullanın.',
                          );
                          return;
                        }
                        const grid = Array.from(
                          { length: Math.max(rows.length, i + pasted.length) },
                          (_, a) =>
                            Array.from(
                              { length: width },
                              (_, b) => pasted[a - i]?.[b - j] ?? rows[a]?.[b] ?? '',
                            ),
                        );
                        set(grid);
                      }}
                    />
                  </td>
                ))}
                <td>
                  {i > 0 && rows.length > 2 && (
                    <button type="button" onClick={() => set(rows.filter((_, idx) => idx !== i))}>
                      Satırı sil
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-4 flex-wrap vk-accent">
        <button
          type="button"
          disabled={rows.length >= 151}
          onClick={() => set([...rows, rows[0].map(() => '')])}
        >
          + Satır
        </button>
        <button
          type="button"
          disabled={rows[0].length >= 12}
          onClick={() => set(rows.map((r) => [...r, '']))}
        >
          + Sütun
        </button>
        <button
          type="button"
          disabled={rows[0].length <= 2}
          onClick={() => {
            if (confirm('Son sütun silinsin mi?')) set(rows.map((r) => r.slice(0, -1)));
          }}
        >
          Son sütunu sil
        </button>
      </div>
    </fieldset>
  );
}
