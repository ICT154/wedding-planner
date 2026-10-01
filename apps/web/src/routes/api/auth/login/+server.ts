import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { users, weddingMembers } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { verifyPassword } from '$lib/server/auth/password';
import { signJwt } from '$lib/server/auth/jwt';
import { setSessionCookie } from '$lib/server/auth/session';
import { err, ok } from '$lib/server/utils/response';
import { z } from 'zod';
import { createAuditLog } from '$lib/server/utils/audit';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

const loginSchema = z.object({
	email: z.string().email(),
	password: z.string().min(1),
});

// POST /api/auth/login
export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
	const body = await request.json().catch(() => null);
	if (!body) return err(400, 'INVALID_BODY', 'Request body tidak valid');

	const parsed = loginSchema.safeParse(body);
	if (!parsed.success) {
		return err(400, 'VALIDATION_ERROR', 'Email atau password tidak valid');
	}

	const { email, password } = parsed.data;

	const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

	if (!user) {
		// Tidak ungkap apakah email ada atau tidak (security)
		return err(401, 'INVALID_CREDENTIALS', 'Email atau password salah');
	}

	// Cek apakah akun dikunci
	if (user.lockedUntil && user.lockedUntil > new Date()) {
		const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
		return err(
			423,
			'ACCOUNT_LOCKED',
			`Akun dikunci sementara. Coba lagi dalam ${minutesLeft} menit.`
		);
	}

	const isValid = await verifyPassword(password, user.passwordHash);

	if (!isValid) {
		const newFailedCount = (user.failedLoginCount ?? 0) + 1;
		const updates: Record<string, unknown> = { failedLoginCount: newFailedCount };

		if (newFailedCount >= MAX_FAILED_ATTEMPTS) {
			const lockUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
			updates.lockedUntil = lockUntil;
		}

		await db.update(users).set(updates as any).where(eq(users.id, user.id));

		await createAuditLog({
			userId: user.id,
			action: 'auth.login_failed',
			entityType: 'user',
			entityId: user.id,
			ipAddress: getClientAddress(),
		});

		return err(401, 'INVALID_CREDENTIALS', 'Email atau password salah');
	}

	// Reset failed attempts
	await db
		.update(users)
		.set({ failedLoginCount: 0, lockedUntil: null, updatedAt: new Date() })
		.where(eq(users.id, user.id));

	// Ambil wedding membership
	const [membership] = await db
		.select()
		.from(weddingMembers)
		.where(eq(weddingMembers.userId, user.id))
		.limit(1);

	const token = await signJwt({ sub: user.id, name: user.name, email: user.email });
	setSessionCookie(cookies, token);

	await createAuditLog({
		userId: user.id,
		weddingId: membership?.weddingId,
		action: 'auth.login_success',
		entityType: 'user',
		entityId: user.id,
		ipAddress: getClientAddress(),
	});

	return ok({
		user: { id: user.id, name: user.name, email: user.email },
		weddingId: membership?.weddingId ?? null,
		role: membership?.role ?? null,
	});
};
