<script lang="ts">
	/** The way around the app: type where to go, or tap a pill. Dashboard and Settings sit beside the send button. */
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { AUTH_FROZEN } from '$lib/auth/freeze';
	import { WHATSAPP_URL } from '$lib/content/contact';
	import { EXPLORE_URL } from '$lib/content/explore';
	import { currentProgramme } from '$lib/home/programme';
	import { places, reply } from '$lib/home/navigator';
	import { chatOpen, thread } from '$lib/stores/chat';
	import Icon from './Icon.svelte';
	import Row from './Row.svelte';

	const PILLS = [['Tests', 'Tests'], ['Lessons', 'Lessons'], ['Results', 'Results'], ['CGPA', 'CGPA'], ['Deadlines', 'Deadlines']];
	let text = '';
	let field: HTMLInputElement;
	let list: HTMLDivElement | undefined;

	$: here = $page.url.pathname;
	$: pills = $chatOpen || here === '/dashboard';

	async function say(said: string) {
		const q = said.trim();
		if (!q) return field.focus();
		const known = currentProgramme($page.data.student ?? null);
		// Browsing every faculty is for the demo and for the first donors; everyone else has one department.
		const r = reply(q, known, places(WHATSAPP_URL, AUTH_FROZEN));
		text = '';
		thread.update((t) => [...t.slice(-19), { me: q, text: r.text, cards: r.cards }]);
		if (r.go) {
			chatOpen.set(false);
			if (r.go.startsWith(EXPLORE_URL)) location.href = r.go; // its own page, not a screen of this one
			else await goto(r.go);
			return;
		}
		chatOpen.set(true);
		await tick();
		list?.scrollTo({ top: list.scrollHeight });
	}
</script>

<svelte:window on:keydown={(e) => e.key === 'Escape' && chatOpen.set(false)} />

{#if $chatOpen}
	<div class="thread" bind:this={list} role="log" aria-label="Chat">
		<div class="in">
			<button type="button" class="btn btn-secondary btn-sm shut" on:click={() => chatOpen.set(false)}><Icon name="close" size={18} /> Close</button>
			{#each $thread as s}
				<p class="me">{s.me}</p>
				<p class="an">{s.text}</p>
				<div class="cards">
					{#each s.cards as c}<Row {...c} on:click={() => chatOpen.set(false)} />{/each}
				</div>
			{:else}
				<p class="an">Type a course, a topic or a page: "fungi", "test on biology", "settings", "year 2".</p>
			{/each}
		</div>
	</div>
{/if}

<div class="bar">
	{#if pills}
		<div class="pills">
			{#each PILLS as [label, ask]}<button type="button" class="pill" on:click={() => say(ask)}>{label}</button>{/each}
		</div>
	{/if}
	<form on:submit|preventDefault={() => say(text)}>
		<label class="box">
			<span class="vh">Where to?</span>
			<input bind:this={field} bind:value={text} autocomplete="off" enterkeyhint="go" placeholder="Course, topic or page" on:focus={() => $thread.length && chatOpen.set(true)} />
			<button type="submit" class="send" aria-label="Send"><Icon name="up" /></button>
		</label>
		<a href="/dashboard" class="side" class:here={here === '/dashboard'} aria-label="Dashboard" title="Dashboard" on:click={() => chatOpen.set(false)}><Icon name="home" size={22} /></a>
		<a href="/settings" class="side" class:here={here === '/settings'} aria-label="Settings" title="Settings" on:click={() => chatOpen.set(false)}><Icon name="settings" size={22} /></a>
	</form>
</div>

<style>
	.bar { position: fixed; inset: auto 0 0; z-index: 50; padding: 0.5rem clamp(0.75rem, 4vw, 1.5rem) calc(0.75rem + env(safe-area-inset-bottom)); background: linear-gradient(transparent, var(--bg) 0.9rem); }
	.pills, form { max-width: 720px; margin: 0 auto; }
	.pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem; margin-bottom: 0.5rem; }
	form { display: flex; align-items: center; gap: 0.35rem; }
	.box { flex: 1; min-width: 0; display: flex; align-items: center; height: 54px; padding: 0 6px 0 1.1rem; border: 1px solid var(--border-2); border-radius: 27px; background: var(--surface); box-shadow: var(--shadow); cursor: text; }
	.box:focus-within { border-color: var(--text); }
	input, input:focus { flex: 1; min-width: 0; padding: 0; border: 0; background: none; box-shadow: none; outline: none; font-size: 1.0625rem; }
	.send { width: 42px; height: 42px; flex: none; display: grid; place-items: center; border: 0; border-radius: 50%; background: var(--fill); color: var(--on-fill); }
	.side { width: 48px; height: 48px; flex: none; display: grid; place-items: center; border: 1px solid var(--border-2); border-radius: 50%; background: var(--surface); }
	.side:hover { border-color: var(--text); }
	.side.here { color: var(--accent); border-color: currentColor; }
	.thread { position: fixed; inset: 0; z-index: 45; overflow-y: auto; background: var(--bg); padding: 1rem clamp(0.75rem, 4vw, 1.5rem) 9.5rem; }
	.in { max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; }
	.shut { align-self: flex-end; position: sticky; top: 0; }
	.me { align-self: flex-end; max-width: 80%; margin: 1rem 0 0.75rem; padding: 0.6rem 1rem; border-radius: 18px 18px 5px 18px; background: var(--fill); color: var(--on-fill); overflow-wrap: anywhere; }
	.an { margin-bottom: 0.4rem; }
	.cards { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-card); padding: 0.25rem; }
	@media (max-width: 420px) { .side { width: 44px; height: 44px; } .pill { padding: 0 0.7rem; font-size: 0.95rem; } }
</style>
