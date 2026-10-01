import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ok, unauthorized, validationError } from '$lib/server/utils/response';
import { hashPassword, verifyPassword } from '$lib/server/auth/password';
import { z } from 'zod';

// GET /api/auth/me
export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) return unauthorized();

	const [user] = await db
		.select({
			id: users.id,
			name: users.name,
			email: users.email,
			phone: users.phone,
			createdAt: users.createdAt
		})
		.from(users)
		.where(eq(users.id, locals.user.id))
		.limit(1);

	return ok({
		user: user || locals.user,
		weddingId: locals.weddingId ?? null,
		role: locals.userRole ?? null
	});
};

const updateProfileSchema = z.object({
	name: z.string().min(2, 'Nama minimal 2 karakter').optional(),
	phone: z.string().optional().nullable(),
	currentPassword: z.string().optional(),
	newPassword: z.string().min(6, 'Password baru minimal 6 karakter').optional()
});

// PATCH /api/auth/me
export const PATCH: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) return unauthorized();

	const body = await request.json().catch(() => ({}));
	const parsed = updateProfileSchema.safeParse(body);

	if (!parsed.success) {
		return validationError(
			parsed.error.errors.map((e) => ({ field: e.path.join('.'), message: e.message }))
		);
	}

	const [currentUser] = await db
		.select()
		.from(users)
		.where(eq(users.id, locals.user.id))
		.limit(1);

	if (!currentUser) return unauthorized();

	let newPasswordHash: string | undefined;

	if (parsed.data.newPassword) {
		if (!parsed.data.currentPassword) {
			return validationError([
				{ field: 'currentPassword', message: 'Password saat ini harus diisi untuk mengganti password' }
			]);
		}

		const isValid = await verifyPassword(parsed.data.currentPassword, currentUser.passwordHash);
		if (!isValid) {
			return validationError([
				{ field: 'currentPassword', message: 'Password saat ini tidak sesuai' }
			]);
		}

		newPasswordHash = await hashPassword(parsed.data.newPassword);
	}

	await db
		.update(users)
		.set({
			name: parsed.data.name ?? currentUser.name,
			phone: parsed.data.phone !== undefined ? parsed.data.phone : currentUser.phone,
			passwordHash: newPasswordHash ?? currentUser.passwordHash,
			updatedAt: new Date()
		})
		.where(eq(users.id, locals.user.id));

	return ok({ message: 'Profil akun berhasil diperbarui' });
};
