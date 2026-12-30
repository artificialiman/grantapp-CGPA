<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageData } from './$types';
	import { firstName } from '$lib/auth/freeze';
	import { readHistory, type PastTest } from '$lib/offline/history';
	import { saveForDepartment } from '$lib/offline/boot';
	import YearDeck from '$lib/components/home/YearDeck.svelte';
	import Icon from '$lib/components/shell/Icon.svelte';
	import { exploreFaculty, exploreFor, exploreHref } from '$lib/content/explore';

	export let data: PageData;
	let name = '';
	let last: PastTest | null = null;

	onMount(async () => {
		name = firstName();
		void saveForDepartment(data.programme);
		try {
			last = (await readHistory()).tests[0] ?? null;
		} catch {
			// Storage blocked: the page simply has no last test to offer.
		}
	});
	$: models = exploreFor(data.programme.departmentSlug);
	$: again = last && data.programme.courses.find((c) => c.packKey === last?.key);
</script>

<svelte:head><title>{data.programme.departmentName} | Grant App CGPA</title></svelte:head>

<div class="page">
	<h1>{data.programme.departmentName}</h1>
	<p class="lead">{name ? `${name}, ` : ''}{data.programme.facultyName}</p>
	{#if last && again}
		<a class="last" href={again.testHref}><span>Last test: {last.title}, <b>{last.correct} of {last.total}</b></span><span class="nx">Next test <Icon name="arrow" size={18} /></span></a>
	{/if}
	{#if models.length}
		<nav class="models" aria-label="3D models">
			<span class="mt"><b>Take it apart</b> {models.length} models for your department. Turn, cut, be tested</span>
			<span class="ml">{#each models.slice(0, 5) as m (m.slug)}<a href={exploreHref(m.slug)} data-sveltekit-reload>{m.title}</a>{/each}<a href={exploreFaculty(data.programme.departmentSlug)} data-sveltekit-reload>All models</a></span>
		</nav>
	{/if}
	<YearDeck programme={data.programme} />
</div>

<style>
	h1, .lead { text-align: center; }
	.last { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 48px; margin-bottom: 1rem; padding: 0.4rem 1.1rem; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--surface); line-height: 1.35; }
	.last b { font-weight: 600; }
	.models { margin-bottom: 1rem; padding: 0.8rem 1.1rem 1rem; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--surface); }
	.mt { display: block; margin-bottom: 0.6rem; line-height: 1.35; }
	.mt b { display: block; font-weight: 600; }
	.ml { display: flex; flex-wrap: wrap; gap: 0.5rem; }
	.ml a { display: inline-flex; align-items: center; min-height: 44px; padding: 0.3rem 1rem; border: 1px solid var(--border); border-radius: 99px; text-decoration: none; }
	.ml a:hover { border-color: currentColor; }
	.nx { display: inline-flex; align-items: center; gap: 0.35rem; font-weight: 600; white-space: nowrap; }
	.last :global(.ic) { transition: transform 0.18s ease; }
	.last:hover :global(.ic) { transform: translateX(3px); }
</style>
