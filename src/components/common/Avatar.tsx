import { useState } from 'react';

export function Avatar({ name, src, size = 36 }: { name: string; src?: string | null; size?: number }) {
  const [failed, setFailed] = useState('');
  const style = { width: size, height: size };
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toLocaleUpperCase('tr');
  return src &&
    src !== failed &&
    (/^https:\/\//.test(src) || src.startsWith('data:image/jpeg;base64,')) ? (
    <img
      src={src}
      alt=""
      style={style}
      referrerPolicy="no-referrer"
      decoding="async"
      onError={() => setFailed(src)}
      className="rounded-full object-cover shrink-0 bg-slate-100"
    />
  ) : (
    <span
      style={style}
      aria-hidden
      className="rounded-full shrink-0 bg-[#0f2942] text-white flex items-center justify-center font-bold"
    >
      {letters || 'VK'}
    </span>
  );
}
