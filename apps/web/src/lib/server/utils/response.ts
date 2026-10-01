import { json } from '@sveltejs/kit';
import type { ApiSuccess, ApiError } from '@wedding/shared-types';

export function ok<T>(data: T, meta?: ApiSuccess<T>['meta'], status = 200) {
	return json({ data, ...(meta ? { meta } : {}) } satisfies ApiSuccess<T>, { status });
}

export function created<T>(data: T) {
	return ok(data, undefined, 201);
}

export function err(
	status: number,
	code: string,
	message: string,
	details?: ApiError['error']['details']
) {
	return json(
		{ error: { code, message, ...(details ? { details } : {}) } } satisfies ApiError,
		{ status }
	);
}

export function unauthorized() {
	return err(401, 'UNAUTHORIZED', 'Autentikasi diperlukan');
}

export function forbidden() {
	return err(403, 'FORBIDDEN', 'Akses ditolak');
}

export function notFound(resource = 'Resource') {
	return err(404, 'NOT_FOUND', `${resource} tidak ditemukan`);
}

export function validationError(details: ApiError['error']['details']) {
	return err(400, 'VALIDATION_ERROR', 'Data tidak valid', details);
}

export function conflict(code: string, message: string) {
	return err(409, code, message);
}
