import { SignJWT, jwtVerify, type JWTPayload } from 'jose';

const secret = new TextEncoder().encode(
	process.env.JWT_SECRET ?? 'fallback_secret_change_in_production'
);

const EXPIRY = parseInt(process.env.JWT_EXPIRY_SECONDS ?? '86400');

export async function signJwt(payload: Record<string, unknown>): Promise<string> {
	return new SignJWT(payload)
		.setProtectedHeader({ alg: 'HS256' })
		.setIssuedAt()
		.setExpirationTime(`${EXPIRY}s`)
		.sign(secret);
}

export async function verifyJwt(token: string): Promise<JWTPayload> {
	const { payload } = await jwtVerify(token, secret);
	return payload;
}
