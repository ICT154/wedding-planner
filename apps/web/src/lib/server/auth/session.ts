import type { Cookies } from '@sveltejs/kit';

const COOKIE_NAME = 'session';
const EXPIRY_SECONDS = parseInt(process.env.JWT_EXPIRY_SECONDS ?? '86400');

export function setSessionCookie(cookies: Cookies, token: string): void {
	cookies.set(COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: process.env.NODE_ENV === 'production',
		maxAge: EXPIRY_SECONDS,
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(COOKIE_NAME, { path: '/' });
}
