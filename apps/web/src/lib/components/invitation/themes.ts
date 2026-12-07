import type { InvitationEvent, InvitationTheme } from '@wedding/shared-types';

export interface ThemePalette {
	id: InvitationTheme;
	name: string;
	tagline: string;
	description: string;
	swatches: [string, string, string, string];
	displayFont: string;
	isDark: boolean;
	pageBg: string;
	bandBg: string;
	surfaceBg: string;
	coverBg: string;
	coverOverlay: string;
	inkPrimary: string;
	inkSecondary: string;
	inkMuted: string;
	accent: string;
	accentSoft: string;
	hairline: string;
	hairlineStrong: string;
	primaryBtn: string;
	secondaryBtn: string;
	inputClass: string;
	badgeAttending: string;
	badgeMaybe: string;
	badgeAbsent: string;
	ornamentColor: string;
}

export const INVITATION_THEMES: Record<InvitationTheme, ThemePalette> = {
	botanical_ivory: {
		id: 'botanical_ivory',
		name: 'Botanical Ivory & Emas',
		tagline: 'Hangat, organik, dan abadi',
		description: 'Kertas gading hangat dengan tinta hijau pinus, aksen kuningan antik, dan ilustrasi daun zaitun lembut.',
		swatches: ['#faf6ed', '#f1e9da', '#1b2a22', '#8f723c'],
		displayFont: "'Cormorant Garamond', Georgia, serif",
		isDark: false,
		pageBg: 'bg-[#faf6ed] text-[#1a2821]',
		bandBg: 'bg-[#f3ece0]',
		surfaceBg: 'bg-[#fefdfb] border-[#dfd4c0]',
		coverBg: 'bg-[#faf6ed] text-[#1a2821]',
		coverOverlay: 'bg-gradient-to-b from-[#17241d]/55 via-[#17241d]/45 to-[#17241d]/75',
		inkPrimary: 'text-[#1a2821]',
		inkSecondary: 'text-[#3c4a42]',
		inkMuted: 'text-[#645a4c]',
		accent: 'text-[#735d33]',
		accentSoft: 'bg-[#f3ecd9] text-[#614d28] border-[#dfd0ad]',
		hairline: 'border-[#e4dac8]',
		hairlineStrong: 'border-[#c4a76d]',
		primaryBtn: 'bg-[#1f3028] hover:bg-[#14201a] text-[#faf6ed] border border-[#1f3028]',
		secondaryBtn: 'bg-transparent hover:bg-[#efe6d6] text-[#1f3028] border border-[#b99c62]',
		inputClass:
			'bg-[#fefdfb] border-[#d6c9b3] text-[#1a2821] placeholder:text-[#867a69] focus:border-[#735d33] focus:ring-[#735d33]/20',
		badgeAttending: 'bg-[#e8f2ec] text-[#1c4b34] border-[#c4decb]',
		badgeMaybe: 'bg-[#f6eedc] text-[#6d5424] border-[#e2cfa4]',
		badgeAbsent: 'bg-[#f5e9e7] text-[#6d2d2a] border-[#e4c6c2]',
		ornamentColor: '#8f723c',
	},
	royal_emerald: {
		id: 'royal_emerald',
		name: 'Royal Emerald Nocturne',
		tagline: 'Megah, intim, dan berkelas malam',
		description: 'Zamrud malam yang dalam dengan sentuhan emas hangat dan tipografi gading bercahaya.',
		swatches: ['#0c1c17', '#142a23', '#d6b87b', '#f5eee0'],
		displayFont: "'Cormorant Garamond', Georgia, serif",
		isDark: true,
		pageBg: 'bg-[#0c1c17] text-[#f5eee0]',
		bandBg: 'bg-[#122620]',
		surfaceBg: 'bg-[#162f27]/95 border-[#2c4a3e]',
		coverBg: 'bg-[#0b1914] text-[#f5eee0]',
		coverOverlay: 'bg-gradient-to-b from-[#091511]/70 via-[#091511]/55 to-[#091511]/88',
		inkPrimary: 'text-[#f6efe2]',
		inkSecondary: 'text-[#d8d1c2]',
		inkMuted: 'text-[#a6b2a9]',
		accent: 'text-[#dfc184]',
		accentSoft: 'bg-[#1d3930] text-[#e5c98f] border-[#426052]',
		hairline: 'border-[#274439]',
		hairlineStrong: 'border-[#b99a5d]',
		primaryBtn: 'bg-[#cfa961] hover:bg-[#dfc07f] text-[#0f1f19] border border-[#cfa961] font-semibold',
		secondaryBtn: 'bg-transparent hover:bg-[#1a362d] text-[#f5eee0] border border-[#b99a5d]/80',
		inputClass:
			'bg-[#10221c] border-[#2e4f43] text-[#f6efe2] placeholder:text-[#8fa096] focus:border-[#d6b87b] focus:ring-[#d6b87b]/25',
		badgeAttending: 'bg-[#1a3d2f] text-[#a6e0be] border-[#2d5d49]',
		badgeMaybe: 'bg-[#362e1d] text-[#ebcd8e] border-[#594b2d]',
		badgeAbsent: 'bg-[#3c2023] text-[#efb4b8] border-[#61343a]',
		ornamentColor: '#cfa961',
	},
	javanese_heritage: {
		id: 'javanese_heritage',
		name: 'Klasik Jawa / Heritage',
		tagline: 'Sakral, hangat, dan berwibawa',
		description: 'Perpaduan warna soga jati, kertas krem klasik, perunggu emas, serta ornamen gunungan dan kawung halus.',
		swatches: ['#f6eee1', '#e8dac4', '#2a1c13', '#8c652a'],
		displayFont: "'Playfair Display', Georgia, serif",
		isDark: false,
		pageBg: 'bg-[#f6eee1] text-[#2a1c13]',
		bandBg: 'bg-[#ede1cd]',
		surfaceBg: 'bg-[#fbf6ed] border-[#d9c5a7]',
		coverBg: 'bg-[#261810] text-[#f6eee1]',
		coverOverlay: 'bg-gradient-to-b from-[#20140d]/65 via-[#20140d]/50 to-[#20140d]/85',
		inkPrimary: 'text-[#2a1c13]',
		inkSecondary: 'text-[#4c392b]',
		inkMuted: 'text-[#6c5746]',
		accent: 'text-[#876024]',
		accentSoft: 'bg-[#efe2ca] text-[#6d4c19] border-[#d2b585]',
		hairline: 'border-[#ddcbb0]',
		hairlineStrong: 'border-[#b88f4a]',
		primaryBtn: 'bg-[#332015] hover:bg-[#22150d] text-[#f7efe2] border border-[#332015]',
		secondaryBtn: 'bg-transparent hover:bg-[#e6d6bc] text-[#332015] border border-[#9e7738]',
		inputClass:
			'bg-[#fbf6ed] border-[#d2bc9a] text-[#2a1c13] placeholder:text-[#866e59] focus:border-[#876024] focus:ring-[#876024]/20',
		badgeAttending: 'bg-[#e7efe5] text-[#234a2d] border-[#c2d7be]',
		badgeMaybe: 'bg-[#f4e8d1] text-[#6e4e1c] border-[#dcc192]',
		badgeAbsent: 'bg-[#f4e4e1] text-[#6e2a24] border-[#dfbdb7]',
		ornamentColor: '#a87d39',
	},
};

export const THEME_LIST: ThemePalette[] = [
	INVITATION_THEMES.botanical_ivory,
	INVITATION_THEMES.royal_emerald,
	INVITATION_THEMES.javanese_heritage,
];

export function getCoupleInitials(groomName?: string | null, brideName?: string | null): [string, string] {
	const g = (groomName || 'P').trim().charAt(0).toUpperCase() || 'P';
	const b = (brideName || 'W').trim().charAt(0).toUpperCase() || 'W';
	return [g, b];
}

export function formatEventDateFullId(dateStr: string | null | undefined): string {
	if (!dateStr) return 'Segera diumumkan';
	const parsed = new Date(`${dateStr}T00:00:00`);
	if (Number.isNaN(parsed.getTime())) return dateStr;
	return new Intl.DateTimeFormat('id-ID', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	}).format(parsed);
}

export function formatRelativeTimeId(isoDate: string): string {
	const target = new Date(isoDate).getTime();
	if (Number.isNaN(target)) return '';
	const diffSec = Math.max(0, Math.floor((Date.now() - target) / 1000));
	if (diffSec < 60) return 'Baru saja';
	const diffMin = Math.floor(diffSec / 60);
	if (diffMin < 60) return `${diffMin} menit lalu`;
	const diffHour = Math.floor(diffMin / 60);
	if (diffHour < 24) return `${diffHour} jam lalu`;
	const diffDay = Math.floor(diffHour / 24);
	if (diffDay < 30) return `${diffDay} hari lalu`;
	return new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	}).format(new Date(target));
}

function toCalendarDateStamp(dateStr: string, timeStr: string): string {
	const cleanDate = dateStr.replace(/-/g, '');
	const [hh = '09', mm = '00'] = (timeStr || '09:00').split(':');
	return `${cleanDate}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`;
}

export function buildGoogleCalendarUrl(event: InvitationEvent, coupleName: string): string {
	const start = toCalendarDateStamp(event.date, event.startTime);
	const fallbackEndHour = String(
		Math.min(23, Number((event.startTime || '09:00').split(':')[0] || 9) + 2)
	).padStart(2, '0');
	const isTimeLike = /^\d{1,2}:\d{2}$/.test(event.endTime || '');
	const end = toCalendarDateStamp(event.date, isTimeLike ? event.endTime! : `${fallbackEndHour}:00`);

	const tzMap: Record<string, string> = {
		WIB: 'Asia/Jakarta',
		WITA: 'Asia/Makassar',
		WIT: 'Asia/Jayapura',
	};

	const params = new URLSearchParams({
		action: 'TEMPLATE',
		text: `${event.title} - Pernikahan ${coupleName}`,
		dates: `${start}/${end}`,
		ctz: tzMap[event.timezone] || 'Asia/Jakarta',
		location: [event.venueName, event.address].filter(Boolean).join(', '),
		details: event.note
			? `Undangan Pernikahan ${coupleName}. ${event.note}`
			: `Undangan Pernikahan ${coupleName}. Kehadiran dan doa restu Anda merupakan kehormatan bagi kami.`,
	});

	return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadEventIcs(event: InvitationEvent, coupleName: string) {
	const start = toCalendarDateStamp(event.date, event.startTime);
	const isTimeLike = /^\d{1,2}:\d{2}$/.test(event.endTime || '');
	const fallbackEndHour = String(
		Math.min(23, Number((event.startTime || '09:00').split(':')[0] || 9) + 2)
	).padStart(2, '0');
	const end = toCalendarDateStamp(event.date, isTimeLike ? event.endTime! : `${fallbackEndHour}:00`);

	const escapeIcs = (text: string) =>
		text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Perencana Pernikahan//Undangan Online//ID',
		'BEGIN:VEVENT',
		`DTSTART:${start}`,
		`DTEND:${end}`,
		`SUMMARY:${escapeIcs(`${event.title} - Pernikahan ${coupleName}`)}`,
		`LOCATION:${escapeIcs([event.venueName, event.address].filter(Boolean).join(', '))}`,
		`DESCRIPTION:${escapeIcs(event.note || `Undangan Pernikahan ${coupleName}`)}`,
		'END:VEVENT',
		'END:VCALENDAR',
	].join('\r\n');

	const blob = new Blob([lines], { type: 'text/calendar;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = `${event.title.toLowerCase().replace(/\s+/g, '-')}.ics`;
	document.body.appendChild(a);
	a.click();
	a.remove();
	URL.revokeObjectURL(url);
}
