import mysql from 'mysql2/promise';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

async function main() {
	console.log('[db:migrate] Running migrations...');

	const connection = await mysql.createConnection({
		host: process.env.DB_HOST ?? 'localhost',
		port: Number(process.env.DB_PORT ?? 3306),
		user: process.env.DB_USER ?? 'root',
		password: process.env.DB_PASSWORD ?? '',
		database: process.env.DB_NAME ?? 'wedding_planner',
		multipleStatements: true,
	});

	// 1. Ensure __drizzle_migrations table exists
	await connection.query(`
		CREATE TABLE IF NOT EXISTS \`__drizzle_migrations\` (
			\`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
			\`hash\` text NOT NULL,
			\`created_at\` bigint DEFAULT NULL,
			PRIMARY KEY (\`id\`)
		)
	`);

	// 2. Fetch applied migrations
	const [appliedRows] = await connection.query<any[]>(
		'SELECT id, hash, created_at FROM `__drizzle_migrations` ORDER BY created_at ASC'
	);
	const appliedTimestamps = new Set(appliedRows.map((r: any) => Number(r.created_at)));

	// 3. Read journal
	const drizzleDir = path.resolve(process.cwd(), 'drizzle');
	const journalPath = path.join(drizzleDir, 'meta', '_journal.json');
	if (!fs.existsSync(journalPath)) {
		throw new Error(`Migration journal not found at ${journalPath}`);
	}

	const journal = JSON.parse(fs.readFileSync(journalPath, 'utf8'));

	for (const entry of journal.entries) {
		const entryWhen = Number(entry.when);
		if (appliedTimestamps.has(entryWhen)) {
			console.log(`[db:migrate] Migration ${entry.tag} already applied. Skipping.`);
			continue;
		}

		console.log(`[db:migrate] Applying migration: ${entry.tag}...`);
		const sqlFilePath = path.join(drizzleDir, `${entry.tag}.sql`);
		if (!fs.existsSync(sqlFilePath)) {
			console.warn(`[db:migrate] Warning: SQL file ${sqlFilePath} not found.`);
			continue;
		}

		const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
		const hash = crypto.createHash('sha256').update(sqlContent).digest('hex');

		const statements = sqlContent
			.split('--> statement-breakpoint')
			.map((s) => s.trim())
			.filter((s) => s.length > 0);

		for (const statement of statements) {
			try {
				await connection.query(statement);
			} catch (err: any) {
				// Handle benign errors when table, column, or index already exists/dropped
				// 1050: ER_TABLE_EXISTS_ERROR
				// 1060: ER_DUP_FIELDNAME
				// 1061: ER_DUP_KEYNAME
				// 1091: ER_CANT_DROP_FIELD_OR_KEY
				const benignCodes = [
					1050,
					1060,
					1061,
					1091,
					'ER_TABLE_EXISTS_ERROR',
					'ER_DUP_FIELDNAME',
					'ER_DUP_KEYNAME',
					'ER_CANT_DROP_FIELD_OR_KEY',
				];
				if (benignCodes.includes(err.errno) || benignCodes.includes(err.code)) {
					console.log(`[db:migrate] Notice: ${err.message || err.code} (safe to skip).`);
				} else {
					console.error(`[db:migrate] Error in statement:\n${statement}`);
					throw err;
				}
			}
		}

		// Record migration as applied
		await connection.query(
			'INSERT INTO `__drizzle_migrations` (`hash`, `created_at`) VALUES (?, ?)',
			[hash, entryWhen]
		);
		console.log(`[db:migrate] Successfully applied: ${entry.tag}`);
	}

	await connection.end();
	console.log('[db:migrate] Migrations complete.');
}

main().catch((err) => {
	console.error('[db:migrate] Migration failed:', err);
	process.exit(1);
});
