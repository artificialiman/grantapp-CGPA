<script lang="ts">
	// Every test runs on the phone, from the saved question bank. If this course's bank is not saved yet it is
	// fetched first; with no bank and no connection the page says so and offers a way on.
	import { onMount } from 'svelte';
	import type { PageData } from './$types';
	import LocalTest from '$lib/components/LocalTest.svelte';
	import { loadPacks, checkForUpdates, applyPlan } from '$lib/offline/sync';

	export let data: PageData;
	let state: 'opening' | 'ready' | 'none' | 'failed' = 'opening';

	async function open() {
		if (!data.packKey) return (state = 'none');
		state = 'opening';
		const key = data.packKey;
		try {
			if (!(await loadPacks([key])).length) {
				const { manifest, plan } = await checkForUpdates(() => false);
				const meta = manifest.packs.filter((p) => p.key === key);
				await applyPlan(manifest, { ...plan, download: meta, remove: [] });
			}
			state = (await loadPacks([key])).length ? 'ready' : 'failed';
		} catch {
			state = 'failed';
		}
	}
	onMount(open);
</script>

<svelte:head><title>Test: {data.name} | Grant App CGPA</title></svelte:head>

<div class="page">
	{#if state === 'opening'}
		<p class="lead">Opening your questions…</p>
	{:else if state === 'ready' && data.packKey}
		{#key data.packKey}<LocalTest packKey={data.packKey} title={data.name} lessons={data.lessons} essays={data.essays} backHref={data.back} />{/key}
	{:else}
		<h1>{data.name}</h1>
		<p class="lead">{state === 'none' ? 'There is no test for this course yet.' : 'These questions are not on your phone yet. Connect once and they stay.'}</p>
		<p class="ways">
			{#if state === 'failed'}<button type="button" class="btn btn-primary" on:click={open}>Try again</button>{/if}
			<a class="btn btn-secondary" href={data.back}>Back to the course</a>
		</p>
	{/if}
</div>

<style>.ways { display: flex; flex-wrap: wrap; gap: 0.6rem; }</style>
