<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { client } from '$lib/supabase';
	import { AUTH_FROZEN, firstName, forgetProgramme, rememberFirstName } from '$lib/auth/freeze';
	import { currentProgramme, type Programme } from '$lib/home/programme';
	import { packsStore } from '$lib/offline/db';
	import { essayFiles, lessonsSaved, saveLessons } from '$lib/offline/boot';
	import { WHATSAPP_URL } from '$lib/content/contact';

	let programme: Programme | null = null;
	let name = '';
	let named = false;
	let theme: 'light' | 'dark' | 'phone' = 'phone';
	let questions = 0;
	let saved = 0;
	let saving = false;
	let failed = false;

	const THEMES = [['phone', 'Same as phone'], ['light', 'Light'], ['dark', 'Dark']] as const;

	async function count() {
		try {
			questions = (await packsStore.getAll()).reduce((n, p) => n + p.pack.questions.length, 0);
		} catch {
			questions = 0;
		}
		saved = await lessonsSaved(programme?.lessons ?? []);
	}
	onMount(() => {
		programme = currentProgramme($page.data.student ?? null);
		name = firstName();
		try {
			const t = localStorage.getItem('theme');
			theme = t === 'light' || t === 'dark' ? t : 'phone';
		} catch {
			theme = 'phone';
		}
		void count();
	});

	function setTheme(t: typeof theme) {
		theme = t;
		const real = t === 'phone' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
		document.documentElement.setAttribute('data-theme', real);
		try {
			if (t === 'phone') localStorage.removeItem('theme');
			else localStorage.setItem('theme', t);
		} catch {
			// Storage blocked: the choice lasts until the app closes.
		}
	}
	function saveName() {
		rememberFirstName(name);
		name = firstName() || name;
		named = true;
	}
	async function keepLessons() {
		saving = true;
		failed = !(await saveLessons(programme?.lessons ?? [], programme ? essayFiles(programme) : []));
		await count();
		saving = false;
	}
	async function signOut() {
		if (AUTH_FROZEN) forgetProgramme();
		else await client.auth.signOut();
		// Saved copies of signed-in pages go too, so a shared phone does not keep them (src/service-worker.ts).
		navigator.serviceWorker?.controller?.postMessage({ type: 'clear-runtime' });
		await goto('/login', { invalidateAll: true });
	}
</script>

<svelte:head><title>Settings | Grant App CGPA</title></svelte:head>

<div class="page">
	<h1>Settings</h1>

	<section>
		<h2>You</h2>
		<form class="line" on:submit|preventDefault={saveName}>
			<label for="nm">First name</label>
			<span class="set"><input id="nm" bind:value={name} autocomplete="given-name" on:input={() => (named = false)} /><button class="btn btn-secondary" disabled={!name.trim()}>{named ? 'Saved' : 'Save'}</button></span>
		</form>
		{#if programme}<p class="line"><span>Department</span><span>{programme.departmentName}, {programme.facultyName}</span></p>{/if}
	</section>

	<section>
		<h2>Theme</h2>
		<div class="pills" role="group" aria-label="Theme">
			{#each THEMES as [t, label]}<button type="button" class="pill" class:strong={theme === t} aria-pressed={theme === t} on:click={() => setTheme(t)}>{label}</button>{/each}
		</div>
	</section>

	<section>
		<h2>On this phone</h2>
		<p class="line"><span>Questions</span><span>{questions.toLocaleString('en-GB')} saved</span></p>
		<div class="line">
			<span>Lessons</span>
			<span class="set">{saved} of {programme?.lessons.length ?? 0} saved
				{#if programme && saved < programme.lessons.length}<button type="button" class="btn btn-secondary btn-sm" disabled={saving} on:click={keepLessons}>{saving ? 'Saving…' : 'Save all'}</button>{/if}
			</span>
		</div>
		{#if failed}<p class="bad" role="alert">Some lessons did not save. What was saved stays; try again on a better connection.</p>{/if}
	</section>

	<section>
		<h2>Help</h2>
		<div class="pills">
			<a class="pill" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">WhatsApp group</a>
			<a class="pill" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Get 1-on-1 tutorial</a>
			<a class="pill" href="/deadlines">Deadlines and reminders</a>
			<a class="pill" href="/upload-course-material">Send course material</a>
		</div>
	</section>

	<button type="button" class="btn btn-secondary" on:click={signOut}>Sign out</button>
</div>

<style>
	section { padding: 0.5rem 0 1.4rem; }
	h2 { font-size: 1.4rem; margin-bottom: 0.4rem; }
	.line { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.4rem 1rem; min-height: 52px; padding: 0.4rem 0; border-top: 1px solid var(--border); }
	.line > :first-child { font-weight: 600; }
	.set { display: inline-flex; align-items: center; gap: 0.6rem; }
	input { width: 11rem; padding: 0.5rem 0.8rem; }
	.pills { display: flex; flex-wrap: wrap; gap: 0.5rem; }
	.bad { color: var(--red); }
</style>
