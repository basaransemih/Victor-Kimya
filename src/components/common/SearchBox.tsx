import { Search } from 'lucide-react';

export function matchesSearch(query: string, ...fields: (string | undefined)[]) {
  const normalize = (s: string) => s.normalize('NFKC').toLocaleLowerCase('tr').replace(/ı/g, 'i');
  return !query.trim() || normalize(fields.join(' ')).includes(normalize(query.trim()));
}

export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="relative block min-w-0 flex-1">
      <Search aria-hidden size={19} className="absolute left-4 top-1/2 -translate-y-1/2 vk-accent" />
      <input
        type="search"
        className="vk-field"
        style={{ paddingLeft: 44 }}
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
