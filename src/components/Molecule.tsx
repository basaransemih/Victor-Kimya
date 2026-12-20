import { Check, RotateCcw, Atom } from 'lucide-react';
import { useState } from 'react';

const models = [
  { formula: 'H₂O', name: 'Su', shape: 'Açısal', atoms: ['H', 'O', 'H'] },
  { formula: 'CO₂', name: 'Karbondioksit', shape: 'Doğrusal', atoms: ['O', 'C', 'O'] },
  { formula: 'O₂', name: 'Oksijen', shape: 'Doğrusal', atoms: ['O', 'O'] },
];
const colors = {
  O: ['#adfff4', '#16c3b4', '#006360'],
  H: ['#ffffff', '#e6f1ff', '#7397be'],
  C: ['#ffebbd', '#f9ac59', '#b55320'],
};

export function Molecule() {
  const [index, choose] = useState(0);
  const [answer, setAnswer] = useState<number>();
  const model = models[index];
  const points = [
    [
      [104, 223],
      [240, 118],
      [376, 223],
    ],
    [
      [88, 162],
      [240, 162],
      [392, 162],
    ],
    [
      [158, 162],
      [322, 162],
    ],
  ][index];
  return (
    <section className="molecule" aria-label="Molekül modelleri">
      <h2 className="flex items-center gap-2 font-bold">
        <Atom aria-hidden size={22} /> Molekül alıştırması
      </h2>
      <div className="grid grid-cols-3 gap-2 my-3">
        {models.map(({ formula, name }, i) => (
          <button
            key={name}
            aria-pressed={index === i}
            onClick={() => {
              choose(i);
              setAnswer(undefined);
            }}
          >
            {formula}
          </button>
        ))}
      </div>
      <svg viewBox="0 0 480 328" aria-hidden="true">
        <defs>
          {Object.entries(colors).map(([symbol, stops]) => (
            <radialGradient id={symbol} key={symbol} cx=".32" cy=".22" r=".8">
              {stops.map((color, i) => (
                <stop key={color} offset={i / 2} stopColor={color} />
              ))}
            </radialGradient>
          ))}
        </defs>
        <g fill="none" stroke="#657aae" opacity=".26">
          <circle cx="240" cy="164" r="152" strokeDasharray="2 6" />
          <ellipse cx="240" cy="164" rx="234" ry="112" transform="rotate(-17 240 164)" />
        </g>
        {index === 0 ? (
          <polyline points="104,223 240,118 376,223" stroke="#cbe4ed" strokeWidth="19" fill="none" />
        ) : (
          [149, 175].map((y) => (
            <path key={y} d={'M100 ' + y + 'h280'} stroke="#cbe4ed" strokeWidth="13" />
          ))
        )}
        {model.atoms.map((atom, i) => (
          <g key={i} transform={'translate(' + points[i].join(' ') + ')'}>
            <circle r={atom === 'H' ? 50 : 72} fill={'url(#' + atom + ')'} />
            <text textAnchor="middle" y="12" fontSize="34" fontWeight="700" fill="#09283c">
              {atom}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between gap-2" aria-live="polite">
        <h3 className="text-xl sm:text-2xl font-bold">{model.name}</h3>
        <span className="text-teal-100 text-sm">{model.shape}</span>
      </div>
      <p className="mt-3 mb-2" id="atom-question">
        Bir molekülde toplam kaç atom var?
      </p>
      <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="atom-question">
        {[2, 3, 4].map((count) => (
          <button key={count} aria-pressed={answer === count} onClick={() => setAnswer(count)}>
            {count}
          </button>
        ))}
      </div>
      <p role="status" className="flex gap-2 items-center mt-3 text-sm min-h-6">
        {answer !== undefined &&
          (answer === model.atoms.length ? (
            <>
              <Check aria-hidden size={18} /> Doğru, {answer} atom var.
            </>
          ) : (
            <>
              <RotateCcw aria-hidden size={17} /> Modeldeki küreleri sayıp tekrar dene.
            </>
          ))}
      </p>
    </section>
  );
}
