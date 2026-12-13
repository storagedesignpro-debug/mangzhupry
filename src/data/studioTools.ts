export type StudioTabId =
  | 'home'
  | 'product-studio'
  | 'carousel-builder'
  | 'promo-content'
  | 'scene-video-ai'
  | 'create-character'
  | 'voiceover-ai'
  | 'culinary-visual-ai';

export interface StudioToolItem {
  id: StudioTabId;
  indexLabel: string;
  name: string;
  categoryLabel: string;
  type: 'home' | 'text' | 'image';
  shortDesc: string;
  placeholder?: string;
  example?: string;
  ctaLabel?: string;
}

export interface PoseOption {
  label: string;
  shortHint: string;
}

export interface RatioOption {
  label: string;
  dimensions: string;
}

export interface VoicePersona {
  id: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  label: string;
  tone: string;
}

export const STUDIO_TOOLS: StudioToolItem[] = [
  {
    id: 'home',
    indexLabel: '00',
    name: 'Home',
    categoryLabel: 'Beranda Studio',
    type: 'home',
    shortDesc: 'Pusat navigasi seluruh alat produksi visual dan konten kreatif.',
  },
  {
    id: 'product-studio',
    indexLabel: '01',
    name: 'Product Studio',
    categoryLabel: 'Foto Komersial',
    type: 'text',
    shortDesc: '80+ Variasi konsep foto produk komersial premium',
    placeholder:
      'Contoh: Botol serum wajah kaca matte warna hijau zamrud dengan tutup kayu, target audiens wanita usia 25-35 tahun...',
    example:
      'Botol parfum kaca minimalis elegan dengan aroma teh hijau & kayu cedar, target pasar profesional muda di perkotaan.',
    ctaLabel: 'Generate Konsep Product Studio',
  },
  {
    id: 'carousel-builder',
    indexLabel: '02',
    name: 'Carousel Builder',
    categoryLabel: 'Media Sosial',
    type: 'text',
    shortDesc: 'Generator naskah & visual multi-slide media sosial',
    placeholder:
      'Contoh: Tips menata kamar tidur sempit agar terasa luas dan estetik untuk konten Instagram Carousel 7 slide...',
    example:
      '5 Kesalahan umum saat membuat desain kemasan produk UMKM dan cara memperbaikinya agar terlihat mahal (7 slide Instagram).',
    ctaLabel: 'Generate Naskah Carousel',
  },
  {
    id: 'promo-content',
    indexLabel: '03',
    name: 'Promo Content',
    categoryLabel: 'Kampanye & Copy',
    type: 'text',
    shortDesc: 'Ide konten promosi massal & skrip kampanye',
    placeholder:
      'Contoh: Promo Payday Diskon 30% untuk koleksi tas kerja kulit sintetis premium selama 3 hari...',
    example:
      'Kampanye Grand Launching kopi susu literan kemasan botol kaca untuk promo bundling beli 2 gratis 1.',
    ctaLabel: 'Generate Paket Promo',
  },
  {
    id: 'scene-video-ai',
    indexLabel: '04',
    name: 'Scene & Video AI',
    categoryLabel: 'Storyboard Sinematik',
    type: 'text',
    shortDesc: 'Storyboard film & prompt video sinematik',
    placeholder:
      'Contoh: Video komersial 20 detik sepatu lari futuristik di tengah hujan kota malam hari dengan efek slow-motion...',
    example:
      'Iklan sinematik 15 detik jam tangan mewah di atas batu vulkanik dengan percikan air dan pencahayaan golden hour.',
    ctaLabel: 'Generate Storyboard & Prompt',
  },
  {
    id: 'create-character',
    indexLabel: '05',
    name: 'Create Character',
    categoryLabel: 'Visual Karakter AI',
    type: 'image',
    shortDesc: 'Generate karakter visual AI yang konsisten',
    placeholder:
      'Contoh: A friendly young Indonesian female barista wearing a sage green apron over a crisp white shirt, warm natural lighting, studio portrait photography, sharp focus...',
    example:
      'A charismatic young Indonesian creative entrepreneur wearing a tailored emerald green linen blazer over a clean white t-shirt, soft studio key lighting, warm minimalist studio background, sharp focus, photorealistic editorial portrait',
    ctaLabel: 'Generate Karakter',
  },
  {
    id: 'voiceover-ai',
    indexLabel: '06',
    name: 'Voiceover AI',
    categoryLabel: 'Naskah & Suara',
    type: 'text',
    shortDesc: 'Naskah & pengisi suara narasi otomatis',
    placeholder:
      'Contoh: Narasi iklan video profil perusahaan arsitektur modern berdurasi 45 detik dengan nada hangat dan berwibawa...',
    example:
      'Naskah voiceover iklan Reels 30 detik untuk aplikasi manajemen keuangan pribadi yang santai, akrab, dan persuasif.',
    ctaLabel: 'Generate Naskah Voiceover',
  },
  {
    id: 'culinary-visual-ai',
    indexLabel: '07',
    name: 'Culinary Visual AI',
    categoryLabel: 'Visual Kuliner',
    type: 'text',
    shortDesc: 'Poster & konsep promo kuliner sinematik',
    placeholder:
      'Contoh: Menu baru Ramen Kuah Kaldu Ayam Spesial dengan telur omega setengah matang dan taburan nori renyah...',
    example:
      'Croissant pistachio matcha lumer dengan taburan kacang panggang untuk poster promo menu spesial akhir pekan kafe.',
    ctaLabel: 'Generate Konsep Kuliner',
  },
];

export const POSE_OPTIONS: PoseOption[] = [
  { label: 'Menghadap Kedepan', shortHint: 'Front view' },
  { label: 'Menghadap Ke Kiri', shortHint: 'Profile kiri' },
  { label: 'Menghadap Ke Kanan', shortHint: 'Profile kanan' },
  { label: 'Nyerong Kekiri', shortHint: '3/4 kiri' },
  { label: 'Nyerong Ke Kanan', shortHint: '3/4 kanan' },
];

export const RATIO_OPTIONS: RatioOption[] = [
  { label: '1:1', dimensions: '768 × 768' },
  { label: '3:4', dimensions: '576 × 768' },
  { label: '16:9', dimensions: '768 × 432' },
  { label: '9:16', dimensions: '432 × 768' },
];

export const VOICE_PERSONAS: VoicePersona[] = [
  { id: 'Kore', label: 'Kore', tone: 'Jernih & Profesional' },
  { id: 'Puck', label: 'Puck', tone: 'Antusias & Akrab' },
  { id: 'Charon', label: 'Charon', tone: 'Tenang & Berwibawa' },
  { id: 'Zephyr', label: 'Zephyr', tone: 'Hangat & Natural' },
  { id: 'Fenrir', label: 'Fenrir', tone: 'Tegas & Sinematik' },
];
