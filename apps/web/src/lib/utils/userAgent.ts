export interface ParsedUserAgent {
	deviceType: 'Desktop' | 'Mobile' | 'Tablet' | 'Bot' | 'Unknown';
	os: string;
	browser: string;
	summary: string;
	raw: string;
}

export function parseUserAgent(uaString: string | null | undefined): ParsedUserAgent {
	if (!uaString || uaString.trim() === '') {
		return {
			deviceType: 'Unknown',
			os: 'Tidak diketahui',
			browser: 'Tidak diketahui',
			summary: 'Perangkat tidak dikenal',
			raw: '',
		};
	}

	const ua = uaString;

	// 1. Device Type
	let deviceType: ParsedUserAgent['deviceType'] = 'Desktop';
	if (/bot|crawler|spider|crawling/i.test(ua)) {
		deviceType = 'Bot';
	} else if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) {
		deviceType = 'Tablet';
	} else if (/mobi|iphone|ipod|android/i.test(ua)) {
		deviceType = 'Mobile';
	}

	// 2. OS
	let os = 'Sistem Operasi Lainnya';
	if (/windows nt 10\.0/i.test(ua)) {
		os = 'Windows 10 / 11';
	} else if (/windows nt 6\.3/i.test(ua)) {
		os = 'Windows 8.1';
	} else if (/windows nt 6\.2/i.test(ua)) {
		os = 'Windows 8';
	} else if (/windows nt 6\.1/i.test(ua)) {
		os = 'Windows 7';
	} else if (/windows/i.test(ua)) {
		os = 'Windows';
	} else if (/iphone os ([0-9_]+)/i.test(ua)) {
		const match = ua.match(/iphone os ([0-9_]+)/i);
		os = match ? `iOS ${match[1].replace(/_/g, '.')}` : 'iOS';
	} else if (/ipad.*os ([0-9_]+)/i.test(ua)) {
		const match = ua.match(/os ([0-9_]+)/i);
		os = match ? `iPadOS ${match[1].replace(/_/g, '.')}` : 'iPadOS';
	} else if (/mac os x ([0-9_]+)/i.test(ua)) {
		const match = ua.match(/mac os x ([0-9_]+)/i);
		os = match ? `macOS ${match[1].replace(/_/g, '.')}` : 'macOS';
	} else if (/android ([0-9.]+)/i.test(ua)) {
		const match = ua.match(/android ([0-9.]+)/i);
		os = match ? `Android ${match[1]}` : 'Android';
	} else if (/linux/i.test(ua)) {
		os = 'Linux';
	}

	// 3. Browser
	let browser = 'Browser Lainnya';
	if (/edg\/([0-9.]+)/i.test(ua)) {
		const match = ua.match(/edg\/([0-9.]+)/i);
		browser = match ? `Microsoft Edge ${match[1].split('.')[0]}` : 'Microsoft Edge';
	} else if (/opr\/([0-9.]+)|opera/i.test(ua)) {
		const match = ua.match(/opr\/([0-9.]+)/i);
		browser = match ? `Opera ${match[1].split('.')[0]}` : 'Opera';
	} else if (/samsungbrowser\/([0-9.]+)/i.test(ua)) {
		const match = ua.match(/samsungbrowser\/([0-9.]+)/i);
		browser = match ? `Samsung Internet ${match[1].split('.')[0]}` : 'Samsung Internet';
	} else if (/chrome\/([0-9.]+)/i.test(ua)) {
		const match = ua.match(/chrome\/([0-9.]+)/i);
		browser = match ? `Chrome ${match[1].split('.')[0]}` : 'Chrome';
	} else if (/firefox\/([0-9.]+)/i.test(ua)) {
		const match = ua.match(/firefox\/([0-9.]+)/i);
		browser = match ? `Firefox ${match[1].split('.')[0]}` : 'Firefox';
	} else if (/version\/([0-9.]+).*safari/i.test(ua)) {
		const match = ua.match(/version\/([0-9.]+)/i);
		browser = match ? `Safari ${match[1].split('.')[0]}` : 'Safari';
	}

	const summary = `${deviceType} (${os}) • ${browser}`;

	return {
		deviceType,
		os,
		browser,
		summary,
		raw: uaString,
	};
}

