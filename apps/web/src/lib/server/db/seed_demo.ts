import { db } from './index';
import {
  weddings,
  weddingMembers,
  budgetCategories,
  budgetItems,
  payments,
  savingsGoals,
  savingsTransactions,
  vendors,
  vendorPackages,
  vendorEvaluations,
  woComparisons,
  tasks,
  guestGroups,
  guests,
  invitations,
  rsvps,
  qrTokens,
  checkIns,
  guestGifts,
  notifications,
} from './schema';
import { eq } from 'drizzle-orm';
import { ulid } from 'ulid';
import { calcRelativeDeadlineDays, getMilestoneLabel, calculateSavings } from '@wedding/shared-utils';

async function seed() {
  console.log('--- Starting Comprehensive Demo Data Seeding ---');

  const weddingId = '01M3TRMDK0PYP9H60ZY0PY5VM5';
  const userId = '01M3TRMDJZNS4J2VHG03367WMT';

  // 1. Clear existing data for this wedding (except user)
  console.log('Cleaning previous records for weddingId:', weddingId);
  await db.delete(checkIns).where(eq(checkIns.weddingId, weddingId));
  await db.delete(qrTokens).where(eq(qrTokens.id, qrTokens.id)); // tokens cleaned via invitations
  await db.delete(rsvps).where(eq(rsvps.weddingId, weddingId));
  await db.delete(invitations).where(eq(invitations.weddingId, weddingId));
  await db.delete(guests).where(eq(guests.weddingId, weddingId));
  await db.delete(guestGroups).where(eq(guestGroups.weddingId, weddingId));
  await db.delete(guestGifts).where(eq(guestGifts.weddingId, weddingId));
  await db.delete(tasks).where(eq(tasks.weddingId, weddingId));
  await db.delete(woComparisons).where(eq(woComparisons.weddingId, weddingId));
  await db.delete(vendorPackages).where(eq(vendorPackages.id, vendorPackages.id));
  await db.delete(vendors).where(eq(vendors.weddingId, weddingId));
  await db.delete(savingsTransactions).where(eq(savingsTransactions.weddingId, weddingId));
  await db.delete(savingsGoals).where(eq(savingsGoals.weddingId, weddingId));
  await db.delete(payments).where(eq(payments.weddingId, weddingId));
  await db.delete(budgetItems).where(eq(budgetItems.weddingId, weddingId));
  await db.delete(budgetCategories).where(eq(budgetCategories.weddingId, weddingId));
  await db.delete(notifications).where(eq(notifications.weddingId, weddingId));

  // 2. Update Wedding Profile
  const weddingDate = new Date('2027-07-25T08:00:00.000Z');
  const rsvpDeadline = new Date('2027-06-25T23:59:59.000Z');

  await db
    .update(weddings)
    .set({
      groomName: 'Ahmad Ghozali',
      brideName: 'Rossi Rohimah',
      weddingDate,
      venueCity: 'Jakarta Selatan',
      totalPlannedBudget: 150000000,
      contingencyPercentage: 10,
      rsvpDeadline,
      updatedAt: new Date(),
    })
    .where(eq(weddings.id, weddingId));

  console.log('1. Wedding profile updated: Ahmad Ghozali & Rossi Rohimah (25 Juli 2027)');

  // 3. Vendors & Packages
  const vVenueId = ulid();
  await db.insert(vendors).values({
    id: vVenueId,
    weddingId,
    name: 'Puri Ardhya Garini Grand Ballroom',
    category: 'venue',
    location: 'Halim Perdanakusuma, Jakarta Timur',
    serviceArea: 'Jabodetabek',
    priceMin: 28000000,
    priceMax: 35000000,
    capacityMin: 400,
    capacityMax: 1000,
    serviceType: 'Indoor Ballroom',
    eventStyle: 'Traditional & Modern Elegance',
    contactName: 'Ibu Ratna',
    contactPhone: '081288991122',
    contactIg: '@puriardhyagarini',
    status: 'booked',
    notes: 'Ballroom luas, parkiran memadai, ceiling tinggi 7 meter.',
  });

  await db.insert(vendorPackages).values({
    id: ulid(),
    vendorId: vVenueId,
    name: 'Paket Siang Akhir Pekan (Weekend Noon)',
    price: 28500000,
    capacity: 800,
    inclusions: 'Sewa ballroom 4 jam, ruang rias full AC 3 unit, listrik 10.000 watt, panggung pelaminan 18m, izin kepolisian.',
    exclusions: 'Catering, dekorasi, perizinan genset tambahan.',
    isSelected: true,
  });

  const vCateringId = ulid();
  await db.insert(vendors).values({
    id: vCateringId,
    weddingId,
    name: 'Puspa Nusantara Catering',
    category: 'catering',
    location: 'Pancoran, Jakarta Selatan',
    serviceArea: 'Jabodetabek & Bandung',
    priceMin: 35000000,
    priceMax: 70000000,
    capacityMin: 300,
    capacityMax: 1500,
    serviceType: 'Buffet & Food Stalls',
    eventStyle: 'Indonesian Traditional & Asian Fusion',
    contactName: 'Bpk. Danang',
    contactPhone: '081399887766',
    contactIg: '@puspanusantaracatering',
    status: 'booked',
    notes: 'Rasa masakan lezat dan konsisten saat food tasting. Menu andalan: Dendeng Balado & Zuppa Soup.',
  });

  await db.insert(vendorPackages).values({
    id: ulid(),
    vendorId: vCateringId,
    name: 'Paket Melati 500 Porsi + 4 Gubukan Favorit',
    price: 42000000,
    capacity: 500,
    inclusions: 'Buffet utama 500 porsi (6 menu), Gubukan Sate Ayam 200 porsi, Zuppa Soup 200 porsi, Bakso Malang 200 porsi, Es Doger 200 porsi, Dessert buah & pudding segar.',
    exclusions: 'Kue pengantin kustom, stall kopi kekinian.',
    isSelected: true,
  });

  const vDecorId = ulid();
  await db.insert(vendors).values({
    id: vDecorId,
    weddingId,
    name: 'Diamond Florist & Decoration',
    category: 'decoration',
    location: 'Cilandak, Jakarta Selatan',
    serviceArea: 'Jabodetabek',
    priceMin: 18000000,
    priceMax: 30000000,
    serviceType: 'Fresh Flower Decor',
    eventStyle: 'Modern Rustic Botanical',
    contactName: 'Mbak Dewi',
    contactPhone: '081277665544',
    contactIg: '@diamond_decoration',
    status: 'booked',
    notes: 'Kombinasi bunga mawar salem, baby breath, dan ornamen ukiran kayu rustic.',
  });

  const vMuaId = ulid();
  await db.insert(vendors).values({
    id: vMuaId,
    weddingId,
    name: 'Marlene Hariman Makeup Artistry',
    category: 'mua',
    location: 'Tebet, Jakarta Selatan',
    serviceArea: 'Indonesia',
    priceMin: 8000000,
    priceMax: 15000000,
    serviceType: 'Bride Makeup & Hairdo',
    eventStyle: 'Flawless Soft Glam',
    contactName: 'Marlene Studio',
    contactPhone: '081122334455',
    contactIg: '@marlenehariman',
    status: 'booked',
    notes: 'Riasan tahan lama 12 jam, flawless tanpa cakey.',
  });

  const vPhotoId = ulid();
  await db.insert(vendors).values({
    id: vPhotoId,
    weddingId,
    name: 'Kencana Art Photography & Cinema',
    category: 'photography',
    location: 'Kebayoran Baru, Jakarta Selatan',
    serviceArea: 'Jabodetabek & Bali',
    priceMin: 10000000,
    priceMax: 20000000,
    serviceType: 'Photo & Cinematic Video',
    eventStyle: 'Warm Tone Editorial',
    contactName: 'Mas Satria',
    contactPhone: '081855443322',
    contactIg: '@kencanawedding',
    status: 'booked',
    notes: 'Includes 2 Fotografer, 2 Videografer, Drone 4K, Same Day Edit teaser video.',
  });

  const vWoId = ulid();
  await db.insert(vendors).values({
    id: vWoId,
    weddingId,
    name: 'Red Velvet Wedding Organizer',
    category: 'wo',
    location: 'Kemang, Jakarta Selatan',
    serviceArea: 'Jabodetabek',
    priceMin: 15000000,
    priceMax: 30000000,
    serviceType: 'Full Day Coordination & Planning',
    eventStyle: 'Professional & Seamless',
    contactName: 'Kak Natasha',
    contactPhone: '081900112233',
    contactIg: '@redvelvet.wo',
    status: 'negotiating',
    notes: 'Tim berpengalaman 8 tahun mengelola pernikahan ballroom & outdoor.',
  });

  console.log('2. 6 Vendors and packages created');

  // 4. Budget Categories, Items & Payments
  // Cat 1: Venue & Gedung
  const catVenueId = ulid();
  await db.insert(budgetCategories).values({
    id: catVenueId,
    weddingId,
    name: 'Venue & Gedung',
    plannedAmount: 35000000,
    sortOrder: 1,
  });

  const itemGedungId = ulid();
  await db.insert(budgetItems).values({
    id: itemGedungId,
    categoryId: catVenueId,
    weddingId,
    name: 'Sewa Ballroom Puri Ardhya Garini',
    plannedCost: 30000000,
    negotiatedCost: 28500000,
    paidAmount: 10000000,
    paymentDueDate: new Date('2027-05-15'),
    paymentStatus: 'partial',
    vendorId: vVenueId,
    payer: 'Ahmad Ghozali (Groom)',
    notes: 'DP 35% sudah lunas. Sisa Rp 18.500.000 wajib lunas H-60.',
  });

  await db.insert(payments).values({
    id: ulid(),
    budgetItemId: itemGedungId,
    weddingId,
    amount: 10000000,
    paymentType: 'deposit',
    paymentDate: new Date('2026-08-15'),
    payer: 'Ahmad Ghozali',
    paymentMethod: 'Transfer BCA',
    notes: 'DP booking tanggal acara Puri Ardhya Garini',
    recordedBy: userId,
  });

  const itemKebersihanId = ulid();
  await db.insert(budgetItems).values({
    id: itemKebersihanId,
    categoryId: catVenueId,
    weddingId,
    name: 'Izin Gedung, Keamanan & Kebersihan',
    plannedCost: 2500000,
    negotiatedCost: 2500000,
    paidAmount: 2500000,
    paymentDueDate: new Date('2026-08-15'),
    paymentStatus: 'paid',
    payer: 'Ahmad Ghozali (Groom)',
    notes: 'Retribusi resmi pengelola gedung.',
  });

  await db.insert(payments).values({
    id: ulid(),
    budgetItemId: itemKebersihanId,
    weddingId,
    amount: 2500000,
    paymentType: 'full',
    paymentDate: new Date('2026-08-15'),
    payer: 'Ahmad Ghozali',
    paymentMethod: 'Tunai / Cash',
    notes: 'Lunas biaya keamanan & kebersihan gedung',
    recordedBy: userId,
  });

  // Cat 2: Katering
  const catCateringId = ulid();
  await db.insert(budgetCategories).values({
    id: catCateringId,
    weddingId,
    name: 'Katering (Catering)',
    plannedAmount: 50000000,
    sortOrder: 2,
  });

  const itemCateringId = ulid();
  await db.insert(budgetItems).values({
    id: itemCateringId,
    categoryId: catCateringId,
    weddingId,
    name: 'Paket Buffet 500 Porsi + 4 Gubukan Puspa Nusantara',
    plannedCost: 45000000,
    negotiatedCost: 42000000,
    paidAmount: 20000000,
    paymentDueDate: new Date('2027-06-01'),
    paymentStatus: 'partial',
    vendorId: vCateringId,
    payer: 'Ahmad & Rossi',
    notes: 'DP Rp 10.000.000 dan Cicilan ke-2 Rp 10.000.000 telah disetor.',
  });

  await db.insert(payments).values([
    {
      id: ulid(),
      budgetItemId: itemCateringId,
      weddingId,
      amount: 10000000,
      paymentType: 'deposit',
      paymentDate: new Date('2026-08-20'),
      payer: 'Rossi Rohimah',
      paymentMethod: 'Transfer Mandiri',
      notes: 'DP Katering 500 Pax',
      recordedBy: userId,
    },
    {
      id: ulid(),
      budgetItemId: itemCateringId,
      weddingId,
      amount: 10000000,
      paymentType: 'installment',
      paymentDate: new Date('2026-10-05'),
      payer: 'Ahmad Ghozali',
      paymentMethod: 'Transfer Mandiri',
      notes: 'Pembayaran termin ke-2 katering',
      recordedBy: userId,
    },
  ]);

  const itemGubukanEkstraId = ulid();
  await db.insert(budgetItems).values({
    id: itemGubukanEkstraId,
    categoryId: catCateringId,
    weddingId,
    name: 'Gubukan Tambahan (Kambing Guling & Es Krim 200 Porsi)',
    plannedCost: 5000000,
    negotiatedCost: 4500000,
    paidAmount: 0,
    paymentDueDate: new Date('2027-06-15'),
    paymentStatus: 'unpaid',
    payer: 'Keluarga Bride',
    notes: 'Menu pelengkap khusus permintaan keluarga pengantin wanita.',
  });

  // Cat 3: Dekorasi & Pelaminan
  const catDecorId = ulid();
  await db.insert(budgetCategories).values({
    id: catDecorId,
    weddingId,
    name: 'Dekorasi & Pelaminan',
    plannedAmount: 25000000,
    sortOrder: 3,
  });

  const itemDecorId = ulid();
  await db.insert(budgetItems).values({
    id: itemDecorId,
    categoryId: catDecorId,
    weddingId,
    name: 'Dekorasi Pelaminan Rustic & Mini Garden Diamond Florist',
    plannedCost: 22000000,
    negotiatedCost: 20000000,
    paidAmount: 10000000,
    paymentDueDate: new Date('2027-05-20'),
    paymentStatus: 'partial',
    vendorId: vDecorId,
    payer: 'Rossi Rohimah (Bride)',
    notes: 'Sudah deal paket pelaminan 18m, gate masuk, photo booth, & dekorasi lorong.',
  });

  await db.insert(payments).values({
    id: ulid(),
    budgetItemId: itemDecorId,
    weddingId,
    amount: 10000000,
    paymentType: 'deposit',
    paymentDate: new Date('2026-09-01'),
    payer: 'Rossi Rohimah',
    paymentMethod: 'Transfer BCA',
    notes: 'DP 50% Dekorasi Diamond Florist',
    recordedBy: userId,
  });

  // Cat 4: Busana & MUA
  const catMuaId = ulid();
  await db.insert(budgetCategories).values({
    id: catMuaId,
    weddingId,
    name: 'Busana & Makeup Artist (MUA)',
    plannedAmount: 18000000,
    sortOrder: 4,
  });

  const itemMuaId = ulid();
  await db.insert(budgetItems).values({
    id: itemMuaId,
    categoryId: catMuaId,
    weddingId,
    name: 'MUA Akad & Resepsi Pengantin by Marlene Hariman',
    plannedCost: 10000000,
    negotiatedCost: 9500000,
    paidAmount: 9500000,
    paymentDueDate: new Date('2026-09-10'),
    paymentStatus: 'paid',
    vendorId: vMuaId,
    payer: 'Rossi Rohimah (Bride)',
    notes: 'Lunas. Include rias akad nikah, touch up resepsi, & hijab do.',
  });

  await db.insert(payments).values({
    id: ulid(),
    budgetItemId: itemMuaId,
    weddingId,
    amount: 9500000,
    paymentType: 'full',
    paymentDate: new Date('2026-09-10'),
    payer: 'Rossi Rohimah',
    paymentMethod: 'Transfer BCA',
    notes: 'Pelunasan booking MUA Marlene Hariman',
    recordedBy: userId,
  });

  const itemBusanaId = ulid();
  await db.insert(budgetItems).values({
    id: itemBusanaId,
    categoryId: catMuaId,
    weddingId,
    name: 'Sewa Busana Akad, Resepsi, & Beskap Orang Tua',
    plannedCost: 8000000,
    negotiatedCost: 7500000,
    paidAmount: 3000000,
    paymentDueDate: new Date('2027-06-10'),
    paymentStatus: 'partial',
    payer: 'Ahmad Ghozali',
    notes: 'DP sewa busana adat Jawa Modern & Sunda Siger.',
  });

  await db.insert(payments).values({
    id: ulid(),
    budgetItemId: itemBusanaId,
    weddingId,
    amount: 3000000,
    paymentType: 'deposit',
    paymentDate: new Date('2026-09-15'),
    payer: 'Ahmad Ghozali',
    paymentMethod: 'Transfer BNI',
    notes: 'DP busana pengantin & orang tua',
    recordedBy: userId,
  });

  // Cat 5: Dokumentasi
  const catDocId = ulid();
  await db.insert(budgetCategories).values({
    id: catDocId,
    weddingId,
    name: 'Dokumentasi (Foto & Video)',
    plannedAmount: 12000000,
    sortOrder: 5,
  });

  const itemDocId = ulid();
  await db.insert(budgetItems).values({
    id: itemDocId,
    categoryId: catDocId,
    weddingId,
    name: 'Paket All Day Photo & Cinematic Video by Kencana Art',
    plannedCost: 12000000,
    negotiatedCost: 11000000,
    paidAmount: 5000000,
    paymentDueDate: new Date('2027-06-20'),
    paymentStatus: 'partial',
    vendorId: vPhotoId,
    payer: 'Ahmad Ghozali',
    notes: 'DP Rp 5.000.000. Pelunasan H-14 hari H.',
  });

  await db.insert(payments).values({
    id: ulid(),
    budgetItemId: itemDocId,
    weddingId,
    amount: 5000000,
    paymentType: 'deposit',
    paymentDate: new Date('2026-09-22'),
    payer: 'Ahmad Ghozali',
    paymentMethod: 'Transfer Mandiri',
    notes: 'DP Dokumentasi Kencana Art Photography',
    recordedBy: userId,
  });

  // Cat 6: Undangan & Souvenir
  const catInviteId = ulid();
  await db.insert(budgetCategories).values({
    id: catInviteId,
    weddingId,
    name: 'Undangan & Souvenir',
    plannedAmount: 8000000,
    sortOrder: 6,
  });

  const itemInvitePrintId = ulid();
  await db.insert(budgetItems).values({
    id: itemInvitePrintId,
    categoryId: catInviteId,
    weddingId,
    name: 'Cetak Undangan Hardcover Gold Foil & Web Digital',
    plannedCost: 3500000,
    negotiatedCost: 3200000,
    paidAmount: 3200000,
    paymentDueDate: new Date('2026-10-01'),
    paymentStatus: 'paid',
    payer: 'Rossi Rohimah',
    notes: 'Cetak 300 fisik + sistem QR digital terintegrasi WhatsApp.',
  });

  await db.insert(payments).values({
    id: ulid(),
    budgetItemId: itemInvitePrintId,
    weddingId,
    amount: 3200000,
    paymentType: 'full',
    paymentDate: new Date('2026-10-01'),
    payer: 'Rossi Rohimah',
    paymentMethod: 'Transfer BCA',
    notes: 'Lunas cetak undangan fisik & link web',
    recordedBy: userId,
  });

  const itemSouvenirId = ulid();
  await db.insert(budgetItems).values({
    id: itemSouvenirId,
    categoryId: catInviteId,
    weddingId,
    name: 'Souvenir Pouch Kulit Custom Emboss 400 Pcs',
    plannedCost: 4500000,
    negotiatedCost: 4000000,
    paidAmount: 2000000,
    paymentDueDate: new Date('2027-05-01'),
    paymentStatus: 'partial',
    payer: 'Ahmad Ghozali',
    notes: 'DP 50% souvenir.',
  });

  await db.insert(payments).values({
    id: ulid(),
    budgetItemId: itemSouvenirId,
    weddingId,
    amount: 2000000,
    paymentType: 'deposit',
    paymentDate: new Date('2026-10-03'),
    payer: 'Ahmad Ghozali',
    paymentMethod: 'Transfer BCA',
    notes: 'DP 50% souvenir pouch kulit',
    recordedBy: userId,
  });

  console.log('3. Budget categories, items, and payment transactions seeded');

  // 5. Savings Goal & Monthly Transactions
  const savingsGoalId = ulid();
  const savingsTarget = 100000000;
  const currentSavings = 45000000;
  const savingsStartDate = new Date('2026-06-01');

  const savingsCalc = calculateSavings({
    savingsTarget,
    currentSavings,
    weddingDate,
    today: new Date('2026-10-01'),
  });

  await db.insert(savingsGoals).values({
    id: savingsGoalId,
    weddingId,
    savingsTarget,
    currentSavings,
    startDate: savingsStartDate,
    monthlyTarget: savingsCalc.requiredMonthlySaving,
    createdAt: new Date('2026-06-01'),
    updatedAt: new Date(),
  });

  // Monthly transactions from June to October 2026
  const txs = [
    { m: '2026-06-01', t: 6000000, a: 7500000, note: 'Gaji Juni + Tabungan awal' },
    { m: '2026-07-01', t: 6000000, a: 6500000, note: 'Gaji Juli Ahmad & Rossi' },
    { m: '2026-08-01', t: 6000000, a: 8000000, note: 'Gaji Agustus + Bonus proyek sampingan' },
    { m: '2026-09-01', t: 6000000, a: 6000000, note: 'Gaji September pas target' },
    { m: '2026-10-01', t: 6000000, a: 7000000, note: 'Gaji Oktober + Sumbangan keluarga' },
  ];

  for (const t of txs) {
    await db.insert(savingsTransactions).values({
      id: ulid(),
      savingsGoalId,
      weddingId,
      transactionMonth: new Date(t.m),
      targetAmount: t.t,
      actualAmount: t.a,
      notes: t.note,
      recordedBy: userId,
      createdAt: new Date(t.m),
    });
  }

  console.log('4. Savings goals and 5 monthly transactions seeded');

  // 6. WO vs DIY Comparator
  await db.insert(woComparisons).values({
    id: ulid(),
    weddingId,
    woVendorId: vWoId,
    packagePrice: 165000000,
    includedServices: [
      'Gedung Ballroom 4 Jam',
      'Katering 500 Porsi + 4 Gubukan',
      'Dekorasi Pelaminan & Mini Garden Eksklusif',
      'MUA Pengantin & Gaun Lengkap 3 Ganti',
      'Dokumentasi Foto & Cinematic Video Drone',
      'Master of Ceremony (MC) Akad & Resepsi',
      'Live Acoustic Band 4 Musisi',
      'Tim Wedding Organizer Hari H 10 Kru Profesional',
      'Buku Tamu, Kotak Amplop, & Perlengkapan Protokol',
    ],
    excludedServices: [
      'Souvenir Pernikahan Custom',
      'Cetak Undangan Fisik',
      'Mahar Pernikahan & Kotak Seserahan',
    ],
    estimatedCoordHoursPerWeek: '2-3',
    userEffortDescription: 'Pasangan pengantin cukup hadir saat food tasting, fitting pakaian, dan technical meeting akhir. Seluruh koordinasi vendor ditangani oleh Project Officer WO.',
  });

  console.log('5. WO vs DIY comparator data seeded');

  // 7. Timeline Tasks
  const taskList = [
    {
      title: 'Menentukan Konsep Pernikahan & Estimasi Pagu Anggaran',
      description: 'Diskusi bersama kedua keluarga besar mengenai konsep Jawa Modern & kuota tamu 500 undangan.',
      category: 'Perencanaan',
      dueDate: new Date('2026-07-25'),
      priority: 'high' as const,
      status: 'done' as const,
      completedAt: new Date('2026-07-20'),
    },
    {
      title: 'Survey Lokasi & Booking Venue Gedung Pernikahan',
      description: 'Memilih Puri Ardhya Garini karena akses Halim yang mudah dan ballroom bebas pilar.',
      category: 'Venue',
      dueDate: new Date('2026-08-15'),
      priority: 'high' as const,
      status: 'done' as const,
      completedAt: new Date('2026-08-15'),
    },
    {
      title: 'Food Tasting & Pembayaran DP Katering',
      description: 'Tasting menu Puspa Nusantara: Dendeng Balado, Zuppa Soup, & Es Doger.',
      category: 'Katering',
      dueDate: new Date('2026-08-20'),
      priority: 'high' as const,
      status: 'done' as const,
      completedAt: new Date('2026-08-20'),
    },
    {
      title: 'Booking Vendor Dekorasi, MUA, dan Fotografi',
      description: 'Mengunci tanggal untuk Diamond Florist, Marlene Hariman, dan Kencana Art Photography.',
      category: 'Vendor',
      dueDate: new Date('2026-09-15'),
      priority: 'high' as const,
      status: 'done' as const,
      completedAt: new Date('2026-09-15'),
    },
    {
      title: 'Pemesanan Cincin Kawin & Box Mahar Seserahan',
      description: 'Cincin emas putih dan paladium di Mondial Jeweler.',
      category: 'Mahar',
      dueDate: new Date('2026-10-15'),
      priority: 'medium' as const,
      status: 'done' as const,
      completedAt: new Date('2026-10-10'),
    },
    {
      title: 'Finalisasi Desain Undangan Cetak & Link Web Digital',
      description: 'Koreksi penulisan gelar orang tua dan QR Code RSVP WhatsApp.',
      category: 'Undangan',
      dueDate: new Date('2027-04-15'),
      priority: 'high' as const,
      status: 'in_progress' as const,
    },
    {
      title: 'Produksi & Pengambilan Souvenir Pouch Kulit Custom',
      description: 'Memastikan sampel warna coklat tan sesuai persetujuan.',
      category: 'Souvenir',
      dueDate: new Date('2027-05-01'),
      priority: 'medium' as const,
      status: 'in_progress' as const,
    },
    {
      title: 'Technical Meeting Bersama Seluruh Vendor & Pengelola Gedung',
      description: 'Sinkronisasi rundown, layout meja, kelistrikan sound system, dan loading dekorasi.',
      category: 'Koordinasi',
      dueDate: new Date('2027-06-25'),
      priority: 'high' as const,
      status: 'todo' as const,
    },
    {
      title: 'Fitting Akhir Busana Pengantin & Seragam Keluarga',
      description: 'Fitting busana akad putih payet dan kebaya resepsi adat Jawa.',
      category: 'Busana',
      dueDate: new Date('2027-07-05'),
      priority: 'medium' as const,
      status: 'todo' as const,
    },
    {
      title: 'Konfirmasi Rekapitulasi RSVP Tamu & Alokasi Meja VIP',
      description: 'Memastikan daftar tamu VIP dan keluarga inti yang hadir.',
      category: 'Tamu',
      dueDate: new Date('2027-07-15'),
      priority: 'high' as const,
      status: 'todo' as const,
    },
    {
      title: 'Gladi Resik & Serah Terima Mahar/Seserahan ke Panitia',
      description: 'Gladi prosesi kirab pengantin dan drop barang seserahan ke ruang panitia.',
      category: 'Hari H',
      dueDate: new Date('2027-07-24'),
      priority: 'high' as const,
      status: 'todo' as const,
    },
    {
      title: 'Pelaksanaan Hari H: Akad Nikah Pagi & Resepsi Siang',
      description: 'Akad Nikah pukul 08.00 WIB, Resepsi pukul 11.00 - 13.00 WIB di Ballroom Puri Ardhya Garini.',
      category: 'Hari H',
      dueDate: new Date('2027-07-25'),
      priority: 'high' as const,
      status: 'todo' as const,
    },
  ];

  for (const t of taskList) {
    const days = calcRelativeDeadlineDays(weddingDate, t.dueDate);
    const label = getMilestoneLabel(days);

    await db.insert(tasks).values({
      id: ulid(),
      weddingId,
      title: t.title,
      description: t.description,
      category: t.category,
      dueDate: t.dueDate,
      relativeDeadlineDays: days,
      milestoneLabel: label,
      priority: t.priority,
      status: t.status,
      completedAt: t.completedAt,
      createdBy: userId,
      assigneeId: userId,
    });
  }

  console.log('6. 12 Milestone timeline tasks seeded with relative labels');

  // 8. Guest Groups, Guests, Invitations, RSVPs, Check-ins
  const groupsData = [
    {
      name: 'Keluarga Besar Bpk. H. Suparman',
      category: 'family_groom' as const,
      phone: '081211112222',
      guests: [
        { name: 'Bpk. H. Suparman', isPrimary: true, allowsPlusOne: true, plusOne: 'Ibu Hj. Siti Aminah' },
      ],
      inviteCode: 'WP-SUPARMAN',
      rsvpStatus: 'checked_in' as const,
      pax: 2,
      checkedIn: true,
      gift: { type: 'cash' as const, amount: 2000000, desc: 'Amplop tunai keluarga besar Groom', by: 'Meja Penerima Tamu A' },
    },
    {
      name: 'Keluarga Besar Bpk. Rahmat Hidayat',
      category: 'family_bride' as const,
      phone: '081322223333',
      guests: [
        { name: 'Bpk. Rahmat Hidayat', isPrimary: true, allowsPlusOne: true, plusOne: 'Ibu Nurhayati' },
      ],
      inviteCode: 'WP-RAHMAT',
      rsvpStatus: 'attending' as const,
      pax: 2,
      checkedIn: false,
      gift: { type: 'transfer' as const, amount: 2500000, bank: 'BCA', desc: 'Transfer tanda kasih keluarga Bride', by: 'Rekening Pengantin' },
    },
    {
      name: 'Alumni Teknik Informatika UI 2018',
      category: 'friend_groom' as const,
      phone: '081533334444',
      guests: [
        { name: 'Dimas Prasetyo, S.Kom', isPrimary: true, allowsPlusOne: false },
        { name: 'Kevin Jonathan, S.Kom', isPrimary: false, allowsPlusOne: false },
        { name: 'Budi Santoso, S.Kom', isPrimary: false, allowsPlusOne: false },
      ],
      inviteCode: 'WP-ILKOM18',
      rsvpStatus: 'attending' as const,
      pax: 3,
      checkedIn: true,
      gift: { type: 'cash' as const, amount: 1500000, desc: 'Patungan anak-anak TI 2018', by: 'Dimas Prasetyo' },
    },
    {
      name: 'Sahabat SMA Rossi (Trio Cantik)',
      category: 'friend_bride' as const,
      phone: '081744445555',
      guests: [
        { name: 'Anisa Rahmawati, S.E.', isPrimary: true, allowsPlusOne: true, plusOne: 'Fajar Nugroho' },
        { name: 'Citra Lestari, S.Ds.', isPrimary: false, allowsPlusOne: false },
      ],
      inviteCode: 'WP-CITRA',
      rsvpStatus: 'attending' as const,
      pax: 3,
      checkedIn: false,
      gift: { type: 'physical_gift' as const, amount: 0, desc: 'Philips Digital Airfryer 4.1L & Kartu Ucapan Cantik', by: 'Citra & Anisa' },
    },
    {
      name: 'Divisi Software Engineering PT Digital Solusindo',
      category: 'colleague' as const,
      phone: '081855556666',
      guests: [
        { name: 'Farhan Maulana (Tech Lead)', isPrimary: true, allowsPlusOne: false },
        { name: 'Hendra Kusuma (Senior Backend)', isPrimary: false, allowsPlusOne: false },
        { name: 'Rizky Ramadhan (Frontend Eng)', isPrimary: false, allowsPlusOne: false },
      ],
      inviteCode: 'WP-DEVTEAM',
      rsvpStatus: 'attending' as const,
      pax: 3,
      checkedIn: false,
      gift: { type: 'transfer' as const, amount: 1500000, bank: 'Mandiri', desc: 'Transfer amplop patungan kantor', by: 'Farhan Maulana' },
    },
    {
      name: 'Direksi PT Mitra Konstruksi Nusantara',
      category: 'other' as const,
      phone: '081166667777',
      guests: [
        { name: 'Bpk. Ir. Bambang Sugiarto, M.T.', isPrimary: true, allowsPlusOne: true, plusOne: 'Ibu Ratnawati' },
      ],
      inviteCode: 'WP-VIPBAMBANG',
      rsvpStatus: 'attending' as const,
      pax: 2,
      checkedIn: true,
      gift: { type: 'transfer' as const, amount: 3000000, bank: 'BCA', desc: 'Tanda kasih VIP Direksi', by: 'Bpk. Ir. Bambang' },
    },
    {
      name: 'Dosen Pembimbing Skripsi UI',
      category: 'other' as const,
      phone: '081277778888',
      guests: [
        { name: 'Prof. Dr. Ir. Hadi Wibowo, M.Eng.', isPrimary: true, allowsPlusOne: false },
      ],
      inviteCode: 'WP-PROFHADI',
      rsvpStatus: 'not_attending' as const,
      pax: 0,
      checkedIn: false,
    },
    {
      name: 'Warga RT 05 Komplek Griya Asri',
      category: 'other' as const,
      phone: '081388889999',
      guests: [
        { name: 'Bpk. Sugeng Waluyo (Ketua RT)', isPrimary: true, allowsPlusOne: true, plusOne: 'Ibu Sugeng' },
      ],
      inviteCode: 'WP-RTSUGENG',
      rsvpStatus: 'pending' as const,
      pax: 1,
      checkedIn: false,
    },
  ];

  for (const g of groupsData) {
    const groupId = ulid();
    await db.insert(guestGroups).values({
      id: groupId,
      weddingId,
      groupName: g.name,
      contactPhone: g.phone,
      relationshipCategory: g.category,
      notes: 'Tamu kehormatan resepsi',
    });

    let primaryGuestId = '';
    for (const gst of g.guests) {
      const gid = ulid();
      if (gst.isPrimary) primaryGuestId = gid;

      await db.insert(guests).values({
        id: gid,
        groupId,
        weddingId,
        name: gst.name,
        phone: gst.isPrimary ? g.phone : undefined,
        isPrimaryContact: gst.isPrimary,
        allowsPlusOne: gst.allowsPlusOne,
        plusOneName: (gst as any).plusOne || null,
      });
    }

    const invitationId = ulid();
    await db.insert(invitations).values({
      id: invitationId,
      weddingId,
      guestGroupId: groupId,
      invitationCode: g.inviteCode,
      deliveryChannel: 'whatsapp',
      deliveryStatus: g.rsvpStatus === 'pending' ? 'sent' : 'read',
      sentAt: new Date('2026-09-01T10:00:00.000Z'),
      deliveredAt: new Date('2026-09-01T10:05:00.000Z'),
    });

    await db.insert(rsvps).values({
      id: ulid(),
      invitationId,
      weddingId,
      guestGroupId: groupId,
      status: g.rsvpStatus,
      attendeesCount: g.pax,
      respondedAt: g.rsvpStatus !== 'pending' ? new Date('2026-09-02T14:30:00.000Z') : null,
      responseChannel: 'whatsapp',
    });

    const qrTokenId = ulid();
    await db.insert(qrTokens).values({
      id: qrTokenId,
      invitationId,
      token: `TOKEN-${g.inviteCode}-SECURE`,
      validFrom: new Date('2027-07-20'),
      validUntil: new Date('2027-07-26'),
      isActive: true,
    });

    if (g.checkedIn) {
      await db.insert(checkIns).values({
        id: ulid(),
        qrTokenId,
        invitationId,
        weddingId,
        checkedInAt: new Date('2027-07-25T11:15:00.000Z'),
        checkedInBy: userId,
        attendeesCheckedIn: g.pax,
        isManualCheckin: false,
        deviceInfo: 'Samsung Galaxy Scanner A54 - Gate 1',
      });
    }

    if (g.gift) {
      await db.insert(guestGifts).values({
        id: ulid(),
        weddingId,
        guestGroupId: groupId,
        guestId: primaryGuestId || undefined,
        giverName: g.name,
        giftType: g.gift.type,
        amount: g.gift.amount,
        bankDestination: g.gift.bank || (g.gift.type === 'transfer' ? 'BCA' : undefined),
        giftDescription: g.gift.desc,
        receivedAt: new Date('2027-07-25T11:20:00.000Z'),
        receivedBy: g.gift.by,
        notes: 'Diterima dengan doa restu',
      });
    }
  }

  console.log('7. 8 Guest groups, invitations, QR tokens, RSVPs, check-ins, and gifts seeded');

  // 9. Notifications
  await db.insert(notifications).values([
    {
      id: ulid(),
      weddingId,
      userId,
      type: 'payment',
      title: 'Pembayaran DP Katering Berhasil Dicatat',
      body: 'Pembayaran sebesar Rp 10.000.000 kepada Puspa Nusantara Catering telah berhasil diverifikasi.',
      channel: 'in_app',
      isRead: true,
      readAt: new Date('2026-08-20'),
      createdAt: new Date('2026-08-20'),
    },
    {
      id: ulid(),
      weddingId,
      userId,
      type: 'payment',
      title: 'Pengingat: Batas Waktu Pelunasan Venue Gedung',
      body: 'Sisa pelunasan gedung Puri Ardhya Garini sebesar Rp 18.500.000 jatuh tempo pada tanggal 15 Mei 2027.',
      channel: 'in_app',
      isRead: false,
      createdAt: new Date('2026-10-01'),
    },
    {
      id: ulid(),
      weddingId,
      userId,
      type: 'rsvp',
      title: 'Konfirmasi Kehadiran Tamu VIP',
      body: 'Bpk. Ir. Bambang Sugiarto telah mengonfirmasi kehadiran dengan membawa 2 tamu.',
      channel: 'in_app',
      isRead: true,
      readAt: new Date('2026-09-02'),
      createdAt: new Date('2026-09-02'),
    },
    {
      id: ulid(),
      weddingId,
      userId,
      type: 'task',
      title: 'Tugas Selesai: Booking Venue Gedung',
      body: 'Selamat! Tempat pelaksanaan pernikahan telah resmi dibooking.',
      channel: 'in_app',
      isRead: true,
      readAt: new Date('2026-08-15'),
      createdAt: new Date('2026-08-15'),
    },
  ]);

  console.log('8. 4 System notifications seeded');

  console.log('--- ALL DEMO DATA SUCCESSFULLY SEEDED! ---');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
