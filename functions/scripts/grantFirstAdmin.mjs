/**
 * İlk Admin Kullanıcısını Yetkilendirme Betiği (Yalnızca Sunucu / CLI Kullanımı İçin)
 * Kullanım:
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json node scripts/grantFirstAdmin.mjs <USER_UID>
 */
import admin from 'firebase-admin';

const targetUid = process.argv[2];
if (!targetUid) {
  console.error('Kullanım: node scripts/grantFirstAdmin.mjs <USER_UID>');
  process.exit(1);
}

admin.initializeApp();

async function main() {
  await admin.auth().setCustomUserClaims(targetUid, {
    role: 'admin',
    banned: false,
  });

  await admin
    .firestore()
    .collection('users')
    .doc(targetUid)
    .set(
      {
        role: 'admin',
        isBanned: false,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  console.log(`Başarılı: ${targetUid} kullanıcısına Admin yetkisi tanımlandı.`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Hata:', err);
  process.exit(1);
});
