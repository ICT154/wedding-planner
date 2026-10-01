import type { RequestHandler } from './$types';
import { requireAuth } from '$lib/server/utils/guards';
import { ok } from '$lib/server/utils/response';

const WA_API_URL = process.env.WA_API_URL ?? 'http://localhost:3000';
const WA_SESSION_NAME = process.env.WA_SESSION_NAME ?? 'wedding';

export const GET: RequestHandler = async ({ locals }) => {
	const guard = requireAuth(locals);
	if (!guard.ok) return guard.error;

	try {
		const res = await fetch(`${WA_API_URL}/session/qr/check/${WA_SESSION_NAME}`, {
			method: 'GET',
			signal: AbortSignal.timeout(3000)
		});

		if (!res.ok) {
			return ok({
				connected: false,
				status: 'disconnected',
				sessionName: WA_SESSION_NAME,
				serviceOnline: true
			});
		}

		const data = await res.json();
		const sessionStatus = data?.data?.status ?? 'disconnected';
		const isConnected = sessionStatus === 'connected';

		return ok({
			connected: isConnected,
			status: sessionStatus, // 'connected' | 'qr_ready' | 'waiting_qr' | 'disconnected'
			sessionName: WA_SESSION_NAME,
			serviceOnline: true
		});
	} catch (error: any) {
		return ok({
			connected: false,
			status: 'service_offline',
			sessionName: WA_SESSION_NAME,
			serviceOnline: false,
			message: `Service WhatsApp Bot di ${WA_API_URL} tidak dapat dihubungi`
		});
	}
};
