import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			out: 'build'
		}),
		alias: {
			'@wedding/shared-types': '../../packages/shared-types/src/index.ts',
			'@wedding/shared-utils': '../../packages/shared-utils/src/index.ts'
		}
	}
};

export default config;
