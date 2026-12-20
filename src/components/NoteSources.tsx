import { ExternalLink } from 'lucide-react';
import { useLearningSettings } from './admin/LearningSettings';

const highlights = [
  ['18444616912130421', 'Maddenin Halleri · 1'],
  ['18110533451027242', 'Maddenin Halleri · 2'],
  ['18100578803572238', 'Maddenin Halleri · 3'],
  ['18120655162927958', 'Maddenin Halleri · 4'],
  ['17914525632540020', 'Maddenin Halleri · 5'],
  ['18233421085333879', 'Temel Kanunlar · 1'],
  ['18645624622029669', 'Temel Kanunlar · 2'],
  ['18257458909309412', 'Mol Kavramı · 1'],
  ['18118571375028228', 'Mol Kavramı · 2 (A)'],
  ['17912065386670409', 'Mol Kavramı · 2 (B)'],
];
export function NoteSources() {
  const { data, status } = useLearningSettings();
  if (status === 'loading') return null;
  return (
    <>
      {data.showAnnouncement && data.announcement && (
        <aside className="bg-teal-600/10 p-4 rounded-xl whitespace-pre-wrap">
          <strong className="block vk-accent mb-1">Duyuru</strong>
          {data.announcement}
        </aside>
      )}
      {data.showSources && (
        <details className="vk-sources">
          <summary className="py-3 cursor-pointer font-semibold vk-accent text-sm">
            Instagram kaynakları · @biktookimya
          </summary>
          <p className="vk-meta">
            Cengiz Özlük’ün öne çıkanları. Bağlantılar Instagram’da açılır ve giriş gerektirebilir. Aynı
            başlığı taşıyan iki farklı bağlantı A ve B olarak ayrıldı.
          </p>
          <div className="grid sm:grid-cols-2 gap-x-4 my-2">
            {highlights.map(([id, label]) => (
              <a
                key={id}
                href={'https://www.instagram.com/stories/highlights/' + id + '/'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex justify-between items-center vk-accent font-semibold text-sm border-b border-slate-500/20"
              >
                {label}
                <ExternalLink size={16} />
              </a>
            ))}
          </div>
          <a
            href="https://www.instagram.com/biktookimya/"
            target="_blank"
            rel="noopener noreferrer"
            className="vk-accent font-semibold flex items-center"
          >
            Profilin tamamını aç
          </a>
        </details>
      )}
    </>
  );
}
