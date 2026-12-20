import { useStatusEditor, StatusBadge } from '@/components/common/QuestionStatus';
import { useState, useEffect } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/config/firebase';
import { CHEMISTRY_TOPICS, GRADE_LEVELS } from '@/config/constants';
import type { Question } from '@/types/question';
import { lockQuestionForSolving, unlockQuestion } from '@/services/questionService';
import { LectureNotesPage } from './LectureNotesPage';
import { BulkNotes } from '@/components/teacher/BulkNotes';
import { ZoomImage } from '@/components/common/ImageViewer';

export default function TeacherDashboard() {
  const { appUser } = useAuth();
  const [tab, select] = useState('Bekleyenler');
  const [topic, setTopic] = useState('');
  const [grade, setGrade] = useState('');
  const [photo, setPhoto] = useState(false);
  const [message, notify] = useState('');
  const [ready, setReady] = useState(false);
  const uid = appUser?.uid;
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(db, 'users', uid, 'private', 'teaching'),
      (snapshot) => {
        const data = snapshot.data();
        setTopic(data?.topic || '');
        setGrade(data?.grade || '');
        setPhoto(data?.photo === true);
        setReady(true);
      },
      () => {
        setReady(true);
        notify('Kayıtlı tercihler yüklenemedi.');
      },
    );
  }, [uid]);
  if (!uid || !ready) return <p>Panel hazırlanıyor…</p>;
  return (
    <main className="vk-admin mx-auto max-w-6xl space-y-4 p-4">
      <h1 className="font-extrabold text-2xl">Öğretmen paneli</h1>
      <nav aria-label="Öğretmen bölümleri" className="flex gap-1 flex-wrap">
        {['Bekleyenler', 'Üzerimdekiler', 'Çözümlerim', 'Ders notları', 'Toplu yükle', 'Tercihler'].map(
          (item) => (
            <button
              key={item}
              aria-pressed={tab === item}
              className={tab === item ? 'vk-primary' : 'vk-accent px-3'}
              onClick={() => {
                select(item);
                notify('');
              }}
            >
              {item}
            </button>
          ),
        )}
      </nav>
      {tab === 'Tercihler' ? (
        <form
          className="vk-card max-w-lg space-y-4 p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await setDoc(doc(db, 'users', uid, 'private', 'teaching'), {
                topic,
                grade,
                photo,
                updatedAt: serverTimestamp(),
              });
              notify('Tercihler kaydedildi.');
            } catch {
              notify('Kaydedilemedi. Bağlantınızı kontrol edin.');
            }
          }}
        >
          <h2 className="font-bold text-lg">Soru ve çözüm tercihleri</h2>
          <p className="vk-meta">
            Bekleyen soruları açtığınızda bu filtreler uygulanır. Üstlendiğiniz tüm sorular ayrı listede
            kalır.
          </p>
          <label className="block">
            Öncelikli konu
            <select className="vk-field" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">Tüm konular</option>
              {CHEMISTRY_TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block">
            Sınıf
            <select className="vk-field" value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">Tüm sınıflar</option>
              {GRADE_LEVELS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3 min-h-12">
            <input type="checkbox" checked={photo} onChange={(e) => setPhoto(e.target.checked)} />
            Panelden çözüme fotoğraf modunda başla
          </label>
          <button className="vk-primary">Tercihleri kaydet</button>
        </form>
      ) : tab === 'Ders notları' ? (
        <LectureNotesPage mode="notes" />
      ) : tab === 'Toplu yükle' ? (
        <BulkNotes />
      ) : (
        <Queue
          key={tab}
          tab={tab}
          uid={uid}
          name={appUser.displayName}
          topic={topic}
          grade={grade}
          photo={photo}
        />
      )}
      {message && <p role="status">{message}</p>}
    </main>
  );
}

function Queue({
  tab,
  uid,
  name,
  topic,
  grade,
  photo,
}: {
  tab: string;
  uid: string;
  name: string;
  topic: string;
  grade: string;
  photo: boolean;
}) {
  const editor = useStatusEditor();
  const [rows, setRows] = useState<Question[]>([]);
  const [term, search] = useState('');
  const [count, more] = useState(25);
  const [all, toggle] = useState(false);
  const [error, fail] = useState('');
  const [loading, load] = useState(true);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const pending = tab === 'Bekleyenler';
  const solved = tab === 'Çözümlerim';
  useEffect(() => {
    const base = collection(db, 'questions');
    const q = pending
      ? query(base, where('status', '==', 'bekliyor'), orderBy('createdAt', 'desc'), limit(count + 1))
      : solved
        ? query(base, where('solvedBy', '==', uid), limit(count + 1))
        : query(
            base,
            where('lockedBy', '==', uid),
            where('status', '==', 'cozuluyor'),
            limit(count + 1),
          );
    return onSnapshot(
      q,
      (s) => {
        setRows(s.docs.map((d) => ({ ...d.data(), id: d.id }) as Question));
        load(false);
      },
      () => {
        fail('Sorular alınamadı.');
        load(false);
      },
    );
  }, [tab, uid, count]);
  const filtered = rows
    .slice(0, count)
    .filter((r) => {
      if (solved && r.status !== 'cozuldu') return false;
      if (!pending && !solved && r.status !== 'cozuluyor') return false;
      if (pending && !all && ((topic && topic !== r.topic) || (grade && grade !== r.gradeLevel)))
        return false;
      return [r.title, r.studentName, r.topic, r.gradeLevel]
        .join(' ')
        .toLocaleLowerCase('tr')
        .includes(term.toLocaleLowerCase('tr'));
    })
    .sort(
      (a, b) =>
        ((b.solvedAt || b.createdAt)?.toMillis() || 0) - ((a.solvedAt || a.createdAt)?.toMillis() || 0),
    );
  async function handle(q: Question, release = false) {
    if (busy || (release && !confirm('Soruyu havuza geri bırakmak istiyor musunuz?'))) return;
    setBusy(true);
    fail('');
    try {
      if (release) await unlockQuestion(q.id);
      else {
        if (pending) await lockQuestionForSolving(q.id, uid, name);
        navigate('/pool/solve/' + q.id + (photo ? '?input=photo' : ''));
      }
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="font-bold text-lg">
          {tab} · {filtered.length}
        </h2>
        <Link className="vk-accent font-semibold" to="/pool">
          Soru havuzu
        </Link>
      </div>
      {editor.panel}
      <input
        type="search"
        aria-label="Sorularda ara"
        className="vk-field"
        placeholder="Yüklü sorularda başlık, öğrenci veya konu ara"
        value={term}
        onChange={(e) => search(e.target.value)}
      />
      {pending && (topic || grade) && (
        <button className="vk-accent" onClick={() => toggle(!all)}>
          {all
            ? 'Tercihlerimi uygula'
            : [topic, grade].filter(Boolean).join(' · ') + ' · Filtreyi kaldır'}
        </button>
      )}
      {error ? (
        <p role="alert">{error}</p>
      ) : loading ? (
        <p>Yükleniyor…</p>
      ) : (
        !filtered.length && <p>Bu görünümde soru yok.</p>
      )}
      <div className="grid md:grid-cols-2 gap-3">
        {filtered.map((q) => (
          <article key={q.id} className="vk-card p-4 space-y-2">
            <p className="vk-meta">
              {q.topic} · {q.gradeLevel} · {q.studentName}
            </p>
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <StatusBadge status={q.status} />
              {editor.button(q)}
            </div>
            <h3 className="font-bold">{q.title}</h3>
            <div className="flex gap-2 flex-wrap">
              <ZoomImage
                src={q.imageUrl}
                alt={q.title}
                loading="lazy"
                className="rounded-lg h-24 w-28 object-contain"
              />
              {solved && q.solutionImageUrl && (
                <ZoomImage
                  src={q.solutionImageUrl}
                  alt="Çözüm"
                  loading="lazy"
                  className="rounded-lg h-24 w-28 object-contain"
                />
              )}
            </div>
            {solved ? (
              <p>{q.solutionNote}</p>
            ) : (
              <div className="flex gap-3 flex-wrap">
                <button disabled={busy} className="vk-primary" onClick={() => handle(q)}>
                  {pending ? 'Üstlen ve çöz' : 'Devam et'}
                </button>
                {!pending && (
                  <button disabled={busy} onClick={() => handle(q, true)}>
                    Havuza bırak
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
      {rows.length > count && (
        <button className="vk-accent" onClick={() => more((n) => n + 25)}>
          Daha fazla yükle
        </button>
      )}
    </section>
  );
}
