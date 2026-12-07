import type { RequestHandler } from './$types';
import fs from 'node:fs/promises';
import path from 'node:path';
import { requireOwner } from '$lib/server/utils/guards';
import { created, err, forbidden } from '$lib/server/utils/response';
import { generateId } from '$lib/server/utils/ulid';
import { getUploadRootDir } from '$lib/server/invitation/defaults';

const IMAGE_MIME_MAP: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/jpg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
};

const AUDIO_MIME_MAP: Record<string, string> = {
	'audio/mpeg': 'mp3',
	'audio/mp3': 'mp3',
	'audio/mp4': 'm4a',
	'audio/x-m4a': 'm4a',
	'audio/ogg': 'ogg',
	'audio/wav': 'wav',
	'audio/x-wav': 'wav',
};

const IMAGE_EXT_SET = new Set(['jpg', 'jpeg', 'png', 'webp']);
const AUDIO_EXT_SET = new Set(['mp3', 'm4a', 'ogg', 'wav']);

// POST /api/weddings/:id/invitation/upload
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const guard = requireOwner(locals);
	if (!guard.ok) return guard.error;
	if (guard.weddingId !== params.id) return forbidden();

	let formData: FormData;
	try {
		formData = await request.formData();
	} catch {
		return err(400, 'INVALID_FORM', 'Format unggahan tidak valid.');
	}

	const file = formData.get('file');
	const kind = String(formData.get('kind') || 'image');

	if (!(file instanceof File)) {
		return err(400, 'MISSING_FILE', 'Pilih file yang ingin diunggah terlebih dahulu.');
	}

	const isAudio = kind === 'audio';
	const maxImageMb = Math.max(1, Number(process.env.MAX_FILE_SIZE_MB || 5));
	const maxSizeBytes = isAudio ? 12 * 1024 * 1024 : maxImageMb * 1024 * 1024;

	if (file.size === 0) {
		return err(400, 'EMPTY_FILE', 'File kosong tidak dapat diunggah.');
	}

	if (file.size > maxSizeBytes) {
		const limitLabel = isAudio ? '12 MB' : `${maxImageMb} MB`;
		return err(413, 'FILE_TOO_LARGE', `Ukuran file melebihi batas maksimal ${limitLabel}.`);
	}

	const rawExt = path.extname(file.name || '').replace(/^\./, '').toLowerCase();
	const mime = (file.type || '').toLowerCase();

	let ext: string | undefined;
	if (isAudio) {
		ext = AUDIO_MIME_MAP[mime] || (AUDIO_EXT_SET.has(rawExt) ? rawExt : undefined);
		if (!ext) {
			return err(400, 'INVALID_AUDIO', 'Format musik harus MP3, M4A, OGG, atau WAV.');
		}
	} else {
		ext = IMAGE_MIME_MAP[mime] || (IMAGE_EXT_SET.has(rawExt) ? (rawExt === 'jpeg' ? 'jpg' : rawExt) : undefined);
		if (!ext) {
			return err(400, 'INVALID_IMAGE', 'Format gambar harus JPG, PNG, atau WebP.');
		}
	}

	const safeWeddingDir = params.id.replace(/[^a-zA-Z0-9_-]/g, '');
	const filename = `${generateId()}.${ext}`;
	const rootDir = getUploadRootDir();
	const targetDir = path.join(rootDir, 'invitations', safeWeddingDir);
	const targetPath = path.join(targetDir, filename);

	// Extra safety check against directory traversal
	if (!targetPath.startsWith(rootDir)) {
		return err(400, 'INVALID_PATH', 'Lokasi penyimpanan tidak valid.');
	}

	await fs.mkdir(targetDir, { recursive: true });
	const buffer = Buffer.from(await file.arrayBuffer());
	await fs.writeFile(targetPath, buffer);

	const publicUrl = `/api/uploads/invitations/${safeWeddingDir}/${filename}`;

	return created({
		url: publicUrl,
		filename,
		originalName: file.name,
		size: file.size,
		mimeType: file.type || (isAudio ? 'audio/mpeg' : 'image/jpeg'),
	});
};
