import type { UserRole } from '@wedding/shared-types';
import { unauthorized, forbidden } from './response';

export type GuardResult =
	| { ok: false; error: Response }
	| { ok: true; user: NonNullable<App.Locals['user']>; weddingId?: string; role?: UserRole };

/**
 * Guard untuk endpoint yang membutuhkan autentikasi.
 * Gunakan di awal setiap request handler.
 */
export function requireAuth(locals: App.Locals): GuardResult {
	if (!locals.user) {
		return { ok: false, error: unauthorized() };
	}
	return { ok: true, user: locals.user, weddingId: locals.weddingId, role: locals.userRole };
}

/**
 * Guard untuk endpoint yang membutuhkan role tertentu.
 */
export function requireRole(locals: App.Locals, ...allowedRoles: UserRole[]): GuardResult {
	const auth = requireAuth(locals);
	if (!auth.ok) return auth;

	if (!auth.role || !allowedRoles.includes(auth.role)) {
		return { ok: false, error: forbidden() };
	}
	return auth;
}

/**
 * Guard: hanya Bride dan Groom (owner)
 */
export function requireOwner(locals: App.Locals): GuardResult {
	return requireRole(locals, 'bride', 'groom');
}

/**
 * Guard: Bride, Groom, atau Admin
 */
export function requireMember(locals: App.Locals): GuardResult {
	return requireRole(locals, 'bride', 'groom', 'admin');
}
