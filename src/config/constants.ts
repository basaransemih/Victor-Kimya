import { ChemistryTopic } from '@/types/question';

export const CHEMISTRY_TOPICS: ChemistryTopic[] = [
  'TYT Kimya',
  'AYT Kimya',
  'Organik Kimya',
  'Anorganik Kimya',
  'Fizikokimya',
  'Analitik Kimya',
  'Biyokimya',
  'Genel Kimya',
];

export const GRADE_LEVELS = [
  '9. Sınıf',
  '10. Sınıf',
  '11. Sınıf',
  '12. Sınıf',
  'Mezun (TYT/AYT)',
] as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (storage.rules ile birebir uyumlu)

export const QUESTION_LOCK_MINUTES = 25;

export const DEFAULT_CHEMISTRY_CHANNELS = [
  {
    id: 'tyt-kimya',
    name: '#tyt-kimya',
    slug: 'tyt-kimya',
    description: 'Atom, periyodik sistem, türler arası etkileşimler, mol ve karışımlar.',
    topic: 'TYT Kimya',
  },
  {
    id: 'organik-kimya',
    name: '#organik-kimya',
    slug: 'organik-kimya',
    description: 'Hidrokarbonlar, fonksiyonel gruplar, izomerlik ve organik tepkimeler.',
    topic: 'Organik Kimya',
  },
  {
    id: 'ayt-kimya',
    name: '#ayt-kimya',
    slug: 'ayt-kimya',
    description: 'Gazlar, çözeltiler, hız, denge, asit-baz ve elektrokimya.',
    topic: 'AYT Kimya',
  },
  {
    id: 'soru-tartisma',
    name: '#soru-tartisma',
    slug: 'soru-tartisma',
    description: 'Zorlayıcı kimya soruları ve çözüm stratejileri üzerine tartışma.',
    topic: 'Genel Kimya',
  },
] as const;
