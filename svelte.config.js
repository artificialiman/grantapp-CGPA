import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),

	kit: {
		adapter: adapter(),
		// The service worker opens every address from one saved page, so asset addresses must not depend on the page's own.
		paths: { relative: false }
	}
};

export default config;
