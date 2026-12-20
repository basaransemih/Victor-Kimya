import { useRef, useState } from 'react';
import { CheckCircle2, Clock3, PenLine, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { changeQuestionStatus } from '@/services/questionService';
import { QUESTION_LOCK_MINUTES } from '@/config/constants';
import type { Question, QuestionStatus } from '@/types/question';
import { Overlay } from './Overlay';
import { ZoomImage } from './ImageViewer';

export const states = {
  bekliyor: { label: 'Bekliyor', icon: Clock3 },
  cozuluyor: { label: 'Çözülüyor', icon: PenLine },
  cozuldu: { label: 'Çözüldü', icon: CheckCircle2 },
};

export function StatusBadge({ status }: { status: QuestionStatus }) {
  const { label, icon: Icon } = states[status];
  return (
    <span className={'q-state ' + status}>
      <Icon aria-hidden size={16} />
      {label}
    </span>
  );
}

export function useStatusEditor(onSaved?: (next: QuestionStatus) => void) {
  const { role, appUser } = useAuth();
  const [selected, select] = useState<Question>();
  const [notice, announce] = useState('');
  const button = (q: Question) => {
    if (!appUser || role === 'student') return null;
    if (
      role !== 'admin' &&
      ((q.status === 'cozuldu' && q.solvedBy !== appUser.uid) ||
        (q.status === 'cozuluyor' &&
          q.lockedBy !== appUser.uid &&
          (q.lockExpiresAt?.toMillis() ?? Infinity) > Date.now()))
    )
      return null;
    return (
      <button
        type="button"
        className="q-action"
        aria-label={'Durumu değiştir · ' + q.title}
        onClick={() => {
          announce('');
          select(q);
        }}
      >
        <SlidersHorizontal aria-hidden size={17} />
        Durumu değiştir
      </button>
    );
  };
  const panel = (
    <>
      {notice && (
        <div role="status" className="q-notice">
          <CheckCircle2 aria-hidden size={19} />
          {notice}
          <button aria-label="Bilgiyi kapat" onClick={() => announce('')}>
            <X size={18} />
          </button>
        </div>
      )}
      {selected && appUser && role !== 'student' && (
        <StatusForm
          q={selected}
          onClose={() => select(undefined)}
          onSaved={(next) => {
            announce(selected.title + ' · ' + states[next].label);
            onSaved?.(next);
          }}
        />
      )}
    </>
  );
  return { button, panel };
}

function StatusForm({
  q,
  onClose,
  onSaved,
}: {
  q: Question;
  onClose: () => void;
  onSaved: (next: QuestionStatus) => void;
}) {
  const { appUser } = useAuth();
  const form = useRef<HTMLFormElement>(null);
  const [target, choose] = useState<QuestionStatus>(q.status === 'bekliyor' ? 'cozuluyor' : 'bekliyor');
  const [answer, write] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  const expired = q.lockExpiresAt && q.lockExpiresAt.toMillis() <= Date.now();
  const canAnswer =
    q.status === 'bekliyor' || (q.status === 'cozuluyor' && (q.lockedBy === appUser?.uid || expired));
  const reopening = q.status === 'cozuldu';
  async function save() {
    if (busy || !appUser) return;
    setBusy(true);
    fail('');
    try {
      await changeQuestionStatus(q, target, appUser, answer);
      if (form.current?.isConnected) {
        onSaved(target);
        history.back();
      }
    } catch (err) {
      fail(
        err instanceof Error && !('code' in err)
          ? err.message
          : 'Durum güncellenemedi. Bağlantınızı ve soru yetkisini kontrol edin.',
      );
      setBusy(false);
    }
  }
  return (
    <Overlay label="Soru durumunu değiştir" className="vk-solution status-dialog" onClose={onClose}>
      <form
        ref={form}
        className="solution-body space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <header className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Soru durumu</h2>
          <button type="button" aria-label="Durum penceresini kapat" onClick={() => history.back()}>
            <X size={22} />
          </button>
        </header>
        <div className="flex gap-3 items-center">
          {q.imageUrl && (
            <ZoomImage src={q.imageUrl} alt={q.title} className="w-20 h-20 object-contain rounded-lg" />
          )}
          <div className="flex-1 min-w-0">
            <strong>{q.title}</strong>
            <p className="vk-meta mb-1">
              {q.studentName} · {q.topic}
            </p>
            <StatusBadge status={q.status} />
          </div>
        </div>
        {q.description && <p>{q.description}</p>}
        {q.status === 'cozuluyor' && <p className="vk-meta">Üstlenen öğretmen · {q.lockedByName}</p>}
        <fieldset disabled={busy} className="space-y-2">
          <legend className="font-semibold text-sm mb-2">Yeni durum</legend>
          {(['bekliyor', 'cozuluyor', 'cozuldu'] as const).map((status) => {
            if (
              status === q.status ||
              (status === 'cozuluyor' && q.status !== 'bekliyor') ||
              (status === 'cozuldu' && !canAnswer)
            )
              return null;
            const Icon = status === 'bekliyor' ? RotateCcw : states[status].icon;
            return (
              <label key={status} className="state-choice">
                <Icon size={20} aria-hidden />
                <span className="flex-1">{states[status].label}</span>
                <input
                  type="radio"
                  name="status"
                  checked={target === status}
                  onChange={() => choose(status)}
                />
              </label>
            );
          })}
        </fieldset>
        {target === 'cozuldu' ? (
          <label className="block font-semibold">
            Yazılı çözüm
            <textarea
              required
              minLength={3}
              maxLength={2000}
              rows={4}
              className="vk-field mt-2 font-normal"
              value={answer}
              disabled={busy}
              onChange={(e) => write(e.target.value)}
              placeholder="Çözüm adımlarını öğrenciyle paylaşın."
            />
          </label>
        ) : (
          <p className="vk-meta">
            {target === 'cozuluyor'
              ? 'Soru ' + QUESTION_LOCK_MINUTES + ' dakika boyunca size ayrılır.'
              : reopening
                ? 'Soru yeniden havuza açılır. Yeni çözüm gelene kadar önceki yanıt görünür kalır.'
                : 'Soru tekrar tüm öğretmenlere açılır.'}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <button
          className="vk-primary w-full"
          disabled={busy || (target === 'cozuldu' && answer.trim().length < 3)}
        >
          {busy
            ? 'Kaydediliyor…'
            : target === 'cozuldu'
              ? 'Çözümü yayımla'
              : target === 'cozuluyor'
                ? 'Soruyu üstlen'
                : reopening
                  ? 'Yeniden aç'
                  : 'Havuza bırak'}
        </button>
      </form>
    </Overlay>
  );
}
