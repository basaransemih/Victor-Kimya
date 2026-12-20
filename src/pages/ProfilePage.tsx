import { useRef, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar } from '@/components/common/Avatar';
import { GRADE_LEVELS } from '@/config/constants';

async function preparePhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw Error('10 MB veya daha küçük bir JPEG, PNG ya da WebP seçin.');
  const image = await createImageBitmap(file).catch(() => {
    throw Error('Fotoğraf açılamadı. Başka bir dosya deneyin.');
  });
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Bu cihazda fotoğraf hazırlanamadı.');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 256, 256);
    const side = Math.min(image.width, image.height);
    ctx.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      256,
      256,
    );
    for (const quality of [0.88, 0.75, 0.6, 0.45]) {
      const result = canvas.toDataURL('image/jpeg', quality);
      if (result.length <= 64000) return result;
    }
    throw Error('Fotoğraf sıkıştırılamadı.');
  } finally {
    image.close();
  }
}

export default function ProfilePage() {
  const { appUser } = useAuth();
  return appUser ? <ProfileForm key={appUser.uid} /> : <p>Profil yükleniyor…</p>;
}
function ProfileForm() {
  const { appUser: user, firebaseUser, role } = useAuth();
  const [name, setName] = useState(user?.displayName || '');
  const [grade, setGrade] = useState(user?.gradeLevel || '');
  const [source, choose] = useState(
    user?.photoSource || (user?.photoURL?.startsWith('data:') ? 'upload' : 'google'),
  );
  const [custom, change] = useState(user?.photoURL || '');
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  if (!user) return <p>Profil yükleniyor…</p>;
  const google =
    firebaseUser?.providerData?.find((p) => p.providerId === 'google.com')?.photoURL ||
    firebaseUser?.photoURL;
  const photo = source === 'none' ? null : source === 'upload' ? custom : google || user.photoURL;
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    notify('');
    try {
      change(await preparePhoto(file));
      choose('upload');
      notify('Önizleme hazır. Değişikliği kaydedin.');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="vk-admin max-w-xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold">Profil ayarları</h1>
      <form
        className="vk-card p-5 space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || !user) return;
          if (name.trim().length < 2) {
            notify('Adınız en az iki karakter olmalı.');
            return;
          }
          setBusy(true);
          notify('');
          try {
            await updateDoc(doc(db, 'users', user.uid), {
              displayName: name.trim(),
              photoURL: photo,
              photoSource: source,
              ...(role === 'student' ? { gradeLevel: grade || null } : {}),
              updatedAt: serverTimestamp(),
            });
            notify('Profil kaydedildi.');
          } catch {
            notify('Değişiklikler kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.');
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="flex flex-col items-center gap-2">
          <Avatar size={104} name={name} src={photo} />
          <input
            type="file"
            hidden
            ref={picker}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              void pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="vk-primary"
            disabled={busy}
            onClick={() => picker.current?.click()}
          >
            Fotoğraf seç
          </button>
          <div className="flex flex-wrap justify-center gap-4">
            {google && (
              <button
                type="button"
                className="vk-accent"
                onClick={() => {
                  choose('google');
                  notify('');
                }}
              >
                Google fotoğrafını kullan
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                choose('none');
                notify('');
              }}
            >
              Fotoğrafı kaldır
            </button>
          </div>
          <p className="vk-meta text-center">
            Görsel ortadan kare kırpılır. Kaydedince uygulamadaki profilinizde görünür.
          </p>
        </div>
        <label className="block">
          Görünen ad
          <input
            className="vk-field mt-1"
            value={name}
            maxLength={60}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {role === 'student' && (
          <label className="block">
            Sınıf
            <select className="vk-field mt-1" value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">Seçilmedi</option>
              {GRADE_LEVELS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        )}
        {message && <p role="status">{message}</p>}
        <button className="vk-primary w-full" disabled={busy}>
          {busy ? 'İşleniyor…' : 'Profili kaydet'}
        </button>
      </form>
    </main>
  );
}
