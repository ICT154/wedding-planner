export interface DefaultServiceItem {
  name: string;
  category: string;
  sortOrder: number;
}

export const DEFAULT_SERVICES: DefaultServiceItem[] = [
  { name: 'Sewa Ballroom / Gedung Acara (4 Jam)', category: 'Venue & Gedung', sortOrder: 1 },
  { name: 'Ruang Rias & Transit Pengantin (Full AC)', category: 'Venue & Gedung', sortOrder: 2 },
  { name: 'Izin Gedung, Keamanan & Kebersihan', category: 'Venue & Gedung', sortOrder: 3 },
  { name: 'Buffet Utama (500 Porsi)', category: 'Katering (Catering)', sortOrder: 4 },
  { name: 'Gubukan Tradisional & Dessert (4 Stall)', category: 'Katering (Catering)', sortOrder: 5 },
  { name: 'Kue Pengantin Kustom (Wedding Cake)', category: 'Katering (Catering)', sortOrder: 6 },
  { name: 'Konsumsi Khusus Panitia & VIP Family', category: 'Katering (Catering)', sortOrder: 7 },
  { name: 'Dekorasi Pelaminan Eksklusif (16-18 Meter)', category: 'Dekorasi & Pelaminan', sortOrder: 8 },
  { name: 'Mini Garden & Fresh Flower Pelaminan', category: 'Dekorasi & Pelaminan', sortOrder: 9 },
  { name: 'Dekorasi Gate Masuk & Area Penerima Tamu', category: 'Dekorasi & Pelaminan', sortOrder: 10 },
  { name: 'Photo Booth & Lorong Galeri Foto', category: 'Dekorasi & Pelaminan', sortOrder: 11 },
  { name: 'Makeup & Hairdo / Hijab Akad Pengantin', category: 'Busana & MUA', sortOrder: 12 },
  { name: 'Retouch & Hairdo Resepsi Pengantin', category: 'Busana & MUA', sortOrder: 13 },
  { name: 'Sewa Busana Pengantin Akad & Resepsi (2 Ganti)', category: 'Busana & MUA', sortOrder: 14 },
  { name: 'Busana & Rias Kedua Orang Tua & Pagar Ayu', category: 'Busana & MUA', sortOrder: 15 },
  { name: 'Foto Liputan Full Day (2 Fotografer)', category: 'Dokumentasi', sortOrder: 16 },
  { name: 'Cinematic Video & Drone 4K (2 Videografer)', category: 'Dokumentasi', sortOrder: 17 },
  { name: 'Same Day Edit (SDE) Teaser Video', category: 'Dokumentasi', sortOrder: 18 },
  { name: 'Master of Ceremony (MC Akad & Resepsi)', category: 'Hiburan & Sound', sortOrder: 19 },
  { name: 'Live Acoustic Band (4 Musisi / Penyanyi)', category: 'Hiburan & Sound', sortOrder: 20 },
  { name: 'Sound System 5.000 Watt & Mic Wireless', category: 'Hiburan & Sound', sortOrder: 21 },
  { name: 'Tim Wedding Organizer Hari H (8-10 Kru)', category: 'Manajemen WO', sortOrder: 22 },
  { name: 'Penyusunan Rundown, Buku Panduan & Timekeeper', category: 'Manajemen WO', sortOrder: 23 },
  { name: 'Kotak Angpao & Buku Tamu Eksklusif', category: 'Manajemen WO', sortOrder: 24 },
  { name: 'Cetak Undangan Fisik & Web Undangan Digital', category: 'Undangan & Souvenir', sortOrder: 25 },
  { name: 'Souvenir Pernikahan Kustom (400-500 Pcs)', category: 'Undangan & Souvenir', sortOrder: 26 },
  { name: 'Mobil Pengantin & Pengawalan', category: 'Transportasi & Logistik', sortOrder: 27 },
  { name: 'Mahar & Kotak Seserahan Hias', category: 'Mahar & Seserahan', sortOrder: 28 },
];
