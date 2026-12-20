import { matchesSearch } from '@/components/common/SearchBox';
import { useEffect, useRef, useState } from 'react';
import { subscribeLectureNotes, type NotePage } from '@/services/noteService';
import type { LectureNote } from '@/types/note';

export function useNotes(topic: string, kind = 'all', query = '') {
  const [pages, setPages] = useState<(NotePage & { after?: string })[]>([]);
  const [count, request] = useState(1);
  const [retryKey, retry] = useState(0);
  const [error, setError] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [active, select] = useState<string | null>(null);
  const [sequence, setSequence] = useState<LectureNote[]>([]);
  const last = pages[pages.length - 1];
  const unique = new Map<string, LectureNote>();
  pages.forEach((page) => page.notes.forEach((note) => unique.set(note.id, note)));
  const notes = Array.from(unique.values())
    .filter((n) =>
      kind === 'table' ? !!n.table : kind === 'pdf' ? !!n.pdf : kind === 'notes' ? !n.table : true,
    )
    .filter((n) => matchesSearch(query, n.title, n.topic, n.authorName, n.content));
  const loading = pages.length < count && !error;
  const more = !!last?.cursor;
  const offline = !online || !!last?.cached;

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('offline', update);
    window.addEventListener('online', update);
    return () => {
      window.removeEventListener('offline', update);
      window.removeEventListener('online', update);
    };
  }, []);
  // Keep the next listener anchored to the actual end of the previous page.
  // A live insertion or deletion can shift that boundary.
  const listeners = useRef<Array<{ stop: () => void; after?: string }>>([]);
  useEffect(() => {
    const list = listeners.current;
    setError(false);
    return () => {
      list.splice(0).forEach((l) => l.stop());
    };
  }, [topic, retryKey]);
  useEffect(() => {
    const list = listeners.current;
    for (let i = 0; i < count; i++) {
      const cursor = pages[i - 1]?.cursor;
      if (i && !cursor) {
        if (pages[i - 1] && !pages[i - 1].cached) {
          request(i);
          list.splice(i).forEach((l) => l.stop());
          setPages((old) => old.slice(0, i));
        }
        break;
      }
      if (list[i] && list[i].after === cursor?.id) continue;
      list.splice(i).forEach((l) => l.stop());
      const entry = { after: cursor?.id, stop: (): void => {} };
      list.push(entry);
      entry.stop = subscribeLectureNotes(
        topic,
        cursor,
        (page) => {
          if (list[i] !== entry) return;
          setPages((old) => {
            const next = old.slice();
            next[i] = { ...page, after: cursor?.id };
            return next;
          });
        },
        () => {
          if (list[i] === entry) setError(true);
        },
      );
      break;
    }
  }, [pages, count, topic, retryKey]);

  const index = sequence.findIndex((n) => n.id === active);
  useEffect(() => {
    if (!active || loading || error) return;
    const ids = new Set(notes.map((n) => n.id));
    if (pages.some((_, i) => i > 0 && pages[i - 1].cursor?.id !== pages[i].after)) return;
    const before = sequence.map((n) => n.id);
    const first = before.findIndex((id) => ids.has(id));
    const all = Array.from(ids);
    const tail = first < 0 ? all : all.slice(all.indexOf(before[first]));
    const next = Array.from(new Set([...before.filter((id) => ids.has(id)), ...tail]));
    if (offline && !ids.has(active)) return;
    const updated = next.map((id) => unique.get(id)!);
    if (updated.length !== sequence.length || updated.some((n, i) => sequence[i] !== n))
      setSequence(updated);
    if (!ids.has(active)) select(next[index] || next[next.length - 1] || null);
    else if (
      more &&
      !offline &&
      pages[pages.length - 1].notes.some((n) => ids.has(n.id)) &&
      next.indexOf(active) >= next.length - 2
    )
      request(pages.length + 1);
  }, [active, pages, loading, error, offline, index, more]);

  useEffect(() => {
    if (
      !query &&
      kind !== 'all' &&
      !notes.length &&
      more &&
      !loading &&
      !error &&
      !offline &&
      pages.length === 1
    )
      request(2);
  }, [query, kind, notes.length, more, loading, error, offline, pages.length]);
  function open(id: string) {
    setSequence(notes);
    select(id);
  }
  return {
    notes,
    more,
    error,
    offline,
    loading,
    open,
    active,
    select,
    load: () => request(pages.length + 1),
    retry: () => retry((k) => k + 1),
    sequence,
  };
}
