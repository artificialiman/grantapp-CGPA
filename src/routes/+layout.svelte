<script lang="ts">
	import '../app.css';
	import '../glow-shimmer-motion.css';
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { bootOffline } from '$lib/offline/boot';
	import { examActive } from '$lib/stores/examActive';
	import UpdatePrompt from '$lib/components/offline/UpdatePrompt.svelte';
	import { checkNow } from '$lib/notify/client';
	import ChatBar from '$lib/components/shell/ChatBar.svelte';
	import HubNotice from '$lib/components/HubNotice.svelte';

	let online = true;

	// Sign-up, sign-in and choosing a department stand alone: there is nowhere to go yet.
	const ALONE = /^\/(signup|login|onboarding)(\/|$)/;
	// By session, never by address. With no network there is no session to read, and the app still has to work.
	$: shell = !ALONE.test($page.url.pathname) && (!!$page.data.session || !!$page.data.offline);
	// Nothing to wander off to in the middle of a test.
	$: bar = shell && !$examActive;

	onMount(() => {
		const up = () => (online = true);
		const down = () => (online = false);
		window.addEventListener('online', up);
		window.addEventListener('offline', down);
		online = navigator.onLine;
		const stopOffline = bootOffline();
		// Deadline reminders: silent unless the student turned them on (src/lib/notify).
		void checkNow();
		return () => {
			stopOffline();
			window.removeEventListener('online', up);
			window.removeEventListener('offline', down);
		};
	});
</script>

<UpdatePrompt />

{#if bar}
	<header>
		<a href="/dashboard"><img class="lt" src="/brand/cap-navy.webp" alt="" width="30" height="33" /><img class="dk" src="/brand/cap-cream.webp" alt="" width="30" height="33" /> Grant App CGPA</a>
		<span role="status">{online ? '' : 'Offline'}</span>
	</header>
{/if}

<HubNotice app="firstclass" hidden={$examActive} />

<main class:bar><slot /></main>

{#if bar}<ChatBar />{/if}

<style>
	main { min-height: 60vh; }
	main.bar { padding-bottom: 8.5rem; }
	header { display: flex; align-items: center; justify-content: space-between; padding: 0.7rem clamp(1rem, 4vw, 1.5rem) 0.3rem; }
	header a { display: inline-flex; align-items: center; gap: 0.55rem; font-family: var(--font-display); font-size: 1.2rem; font-weight: 600; }
	header span { color: var(--muted); font-size: 0.95rem; }
	.dk { display: none; }
	:global([data-theme='dark']) .lt { display: none; }
	:global([data-theme='dark']) .dk { display: block; }
</style>
