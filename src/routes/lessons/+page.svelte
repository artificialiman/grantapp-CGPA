<script lang="ts">
	import type { PageData } from './$types';
	import { lessonHref, minutes } from '$lib/content/lessons';
	import Row from '$lib/components/shell/Row.svelte';
	export let data: PageData;
</script>

<svelte:head><title>Lessons | Grant App CGPA</title></svelte:head>

<div class="page">
	<h1>Lessons</h1>
	<p class="lead">{data.courses.length ? 'Silent, drawn on screen. Once opened, a lesson works with no network.' : 'No lessons for your courses yet.'}</p>
	{#each data.courses as c}
		<h2>{c.title}</h2>
		<div class="list">{#each c.lessons as l (l.slug)}<Row href={lessonHref(l)} icon="lesson" title={l.title} sub={l.parts.slice(0, 3).join(', ')} end={minutes(l.seconds)} />{/each}</div>
		<p class="origin"><b>From:</b> {Array.from(new Set(c.lessons.map((l) => l.from))).join('; ')}<br /><b>Mostly for:</b> {c.lessons[0].for}</p>
	{/each}
</div>

<style>h2 { font-size: 1.4rem; margin: 1.5rem 0 0.6rem; }</style>
