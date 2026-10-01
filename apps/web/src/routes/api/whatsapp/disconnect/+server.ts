import type { RequestHandler } from './$types';
import { requireAuth } from '$lib/server/utils/guards';
import { ok, err } from '$lib/server/utils/response';

const WA_API_URL = process.env.WA_API_URL ?? 'http://localhost:3000';
const WA_SESSION_NAME = process.env.WA_SESSION_NAME ?? 'wedding';

export const POST: RequestHandler = async ({ locals }) => {
	const guard = requireAuth(locals);
	if (!guard.ok) return guard.error;

	try {
		const res = await fetch(`${WA_API_URL}/session/qr/delete/${WA_SESSION_NAME}`, {
			method: 'DELETE',
			signal: AbortSignal.timeout(5000)
		});

		const json = await res.json().catch(() => null);
		if (!res.ok) {
			return err(res.status, 'WA_DELETE_FAILED', json?.message ?? 'Gagal memutuskan sesi WhatsApp');
		}

		return ok({
			sessionName: WA_SESSION_NAME,
			message: 'Sesi WhatsApp berhasil diputuskan.'
		});
	} catch (error: any) {
		return err(503, 'WA_SERVICE_UNAVAILABLE', `Gagal menghubungkan ke WhatsApp API: ${error?.message}`);
	}
};
