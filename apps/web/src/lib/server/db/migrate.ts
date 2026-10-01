import { migrate } from 'drizzle-orm/mysql2/migrator';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';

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

	const db = drizzle(connection);

	await migrate(db, { migrationsFolder: './drizzle' });

	await connection.end();
	console.log('[db:migrate] Migrations complete.');
}

main().catch((err) => {
	console.error('[db:migrate] Migration failed:', err);
	process.exit(1);
});
