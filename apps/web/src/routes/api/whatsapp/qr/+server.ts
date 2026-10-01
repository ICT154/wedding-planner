import type { RequestHandler } from './$types';
import { requireAuth } from '$lib/server/utils/guards';
import { ok, err } from '$lib/server/utils/response';

const WA_API_URL = process.env.WA_API_URL ?? 'http://localhost:3000';
const WA_SESSION_NAME = process.env.WA_SESSION_NAME ?? 'wedding';

export const GET: RequestHandler = async ({ locals }) => {
	const guard = requireAuth(locals);
	if (!guard.ok) return guard.error;

	try {
		// 1. Coba ambil QR
		let res = await fetch(`${WA_API_URL}/session/qr/get/${WA_SESSION_NAME}`, {
			method: 'GET',
			signal: AbortSignal.timeout(4000)
		});

		// Jika session belum start (404), coba start session dulu
		if (!res.ok) {
			const startRes = await fetch(`${WA_API_URL}/session/start/${WA_SESSION_NAME}`, {
				method: 'POST',
				signal: AbortSignal.timeout(4000)
			});
			if (!startRes.ok) {
				return err(500, 'WA_START_FAILED', 'Gagal menginisialisasi sesi WhatsApp');
			}
			// Tunggu 500ms lalu get lagi
			await new Promise((r) => setTimeout(r, 500));
			res = await fetch(`${WA_API_URL}/session/qr/get/${WA_SESSION_NAME}`, {
				method: 'GET',
				signal: AbortSignal.timeout(4000)
			});
		}

		const data = await res.json();
		return ok({
			sessionName: WA_SESSION_NAME,
			status: data?.data?.status ?? 'waiting_qr',
			qrDataUrl: data?.data?.qrDataUrl ?? null
		});
	} catch (error: any) {
		return err(503, 'WA_SERVICE_UNAVAILABLE', `WhatsApp Bot API tidak merespon: ${error?.message}`);
	}
};
