import type { UserRole } from '@wedding/shared-types';

declare global {
	namespace App {
		interface Locals {
			user?: {
				id: string;
				name: string;
				email: string;
			};
			weddingId?: string;
			userRole?: UserRole;
		}
		interface Error {
			code?: string;
		}
	}
}

export {};
