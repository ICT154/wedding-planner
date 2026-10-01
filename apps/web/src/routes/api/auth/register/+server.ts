import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { users, weddingMembers, weddings } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { verifyPassword, hashPassword } from '$lib/server/auth/password';
import { signJwt } from '$lib/server/auth/jwt';
import { setSessionCookie, clearSessionCookie } from '$lib/server/auth/session';
import { generateId } from '$lib/server/utils/ulid';
import { ok, err, created, validationError } from '$lib/server/utils/response';
import { z } from 'zod';

const registerSchema = z.object({
	name: z.string().min(2).max(100),
	email: z.string().email(),
	password: z.string().min(8).regex(/[a-zA-Z]/).regex(/[0-9]/),
	role: z.enum(['bride', 'groom']),
	weddingDate: z.string().date().optional(),
});

// POST /api/auth/register
export const POST: RequestHandler = async ({ request, cookies }) => {
	const body = await request.json().catch(() => null);
	if (!body) return err(400, 'INVALID_BODY', 'Request body tidak valid');

	const parsed = registerSchema.safeParse(body);
	if (!parsed.success) {
		return validationError(
			parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
		);
	}

	const { name, email, password, role, weddingDate } = parsed.data;

	// Cek email sudah terdaftar
	const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
	if (existing.length > 0) {
		return err(409, 'EMAIL_EXISTS', 'Email sudah terdaftar');
	}

	const passwordHash = await hashPassword(password);
	const userId = generateId();
	const weddingId = generateId();
	const memberId = generateId();
	const targetWeddingDate = weddingDate ? new Date(weddingDate) : new Date(Date.now() + 180 * 86400 * 1000);

	// Transaction: buat user + wedding + member
	await db.transaction(async (tx) => {
		await tx.insert(users).values({
			id: userId,
			email,
			passwordHash,
			name,
			isVerified: false,
			failedLoginCount: 0,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		await tx.insert(weddings).values({
			id: weddingId,
			brideName: role === 'bride' ? name : null,
			groomName: role === 'groom' ? name : null,
			weddingDate: targetWeddingDate,
			status: 'active',
			totalPlannedBudget: 0,
			contingencyPercentage: 5,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		await tx.insert(weddingMembers).values({
			id: memberId,
			weddingId,
			userId,
			role,
			joinedAt: new Date(),
		});
	});

	const token = await signJwt({ sub: userId, name, email });
	setSessionCookie(cookies, token);

	return created({
		user: { id: userId, name, email },
		weddingId,
		role,
	});
};
