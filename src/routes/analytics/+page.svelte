<script lang="ts">
	// Results from the phone first, so the page opens with no network. The online mastery sets are added when they arrive.
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { readHistory, when, type History } from '$lib/offline/history';
	import { currentProgramme } from '$lib/home/programme';

	type Row = { cognitive_pattern: string; information_type: string; attempts: number; correct: number; mastery_score: number | null; courses: { name: string } | null };
	let history: History | null = null;
	let blocked = false;
	let mastery: Row[] = [];
	let showAll = false;

	onMount(async () => {
		try {
			history = await readHistory();
		} catch {
			blocked = true;
		}
		try {
			const res = await fetch('/api/my-mastery');
			if (res.ok) mastery = (await res.json()).rows;
		} catch {
			// No network: the results on the phone are already on screen.
		}
	});
	$: courses = currentProgramme($page.data.student ?? null)?.courses ?? [];
	const link = (key: string) => courses.find((c) => c.packKey === key)?.testHref ?? null;
	$: tests = showAll ? (history?.tests ?? []) : (history?.tests ?? []).slice(0, 8);
</script>

<svelte:head><title>Results | Grant App CGPA</title></svelte:head>

<div class="page">
	<h1>Results</h1>
	{#if blocked}
		<p class="lead">This browser is not letting the app keep results. Private browsing does that; a normal window works.</p>
	{:else if !history}
		<p class="lead">Reading your results…</p>
	{:else if !history.tests.length}
		<p class="lead">No tests sat on this phone yet.</p>
		<a class="btn btn-primary" href="/dashboard">Choose a test</a>
	{:else}
		{#if history.areas.length}
			<h2>Weakest areas first</h2>
			<ul class="areas">
				{#each history.areas.slice(0, 6) as a}
					<li><span>{a.label}</span><span class="n">{a.percent}%</span><span class="track"><span style="width: {a.percent}%"></span></span></li>
				{/each}
			</ul>
		{/if}
		<h2>Tests</h2>
		<ul class="tests">
			{#each tests as t (t.id)}
				<li><span class="nm">{t.title}<small>{when(t.at)}</small></span><span class="n">{t.correct} of {t.total}</span>{#if link(t.key)}<a class="btn btn-secondary btn-sm" href={link(t.key)}>Next test</a>{/if}</li>
			{/each}
		</ul>
		{#if history.tests.length > 8 && !showAll}<button type="button" class="btn btn-secondary btn-sm" on:click={() => (showAll = true)}>All {history.tests.length} tests</button>{/if}
	{/if}
	{#if mastery.length}
		<h2>100-day mastery sets</h2>
		<ul class="tests">
			{#each mastery as m}<li><span class="nm">{m.courses?.name ?? 'Course'}<small>{m.cognitive_pattern}, {m.information_type}</small></span><span class="n">{m.correct} of {m.attempts}</span></li>{/each}
		</ul>
	{/if}
</div>

<style>
	h2 { font-size: 1.4rem; margin: 1.75rem 0 0.6rem; }
	ul { list-style: none; }
	.areas li { display: grid; grid-template-columns: 1fr auto; gap: 0.25rem 1rem; padding: 0.45rem 0; }
	.track { grid-column: 1 / -1; height: 6px; border-radius: 3px; background: var(--surface-2); overflow: hidden; }
	.track span { display: block; height: 100%; background: var(--accent); }
	.n { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
	.tests li { display: flex; align-items: center; gap: 1rem; padding: 0.7rem 0; border-top: 1px solid var(--border); }
	.nm { flex: 1; min-width: 0; line-height: 1.3; }
	small { display: block; color: var(--muted); font-size: 0.95rem; }
</style>
