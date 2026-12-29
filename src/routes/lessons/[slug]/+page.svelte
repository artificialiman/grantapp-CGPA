<script lang="ts">
	import type { PageData } from './$types';
	import { WHATSAPP_URL } from '$lib/content/contact';
	import { essayCount, essayHref } from '$lib/content/essays';
	import { lessonHref } from '$lib/content/lessons';
	import Icon from '$lib/components/shell/Icon.svelte';
	export let data: PageData;
</script>

<svelte:head><title>{data.lesson.title} | Grant App CGPA</title></svelte:head>

<div class="page">
	<h1>{data.lesson.title}</h1>
	<p class="lead">{#if data.course}<a href={data.course.href}>{data.lesson.course_title}</a>{:else}{data.lesson.course_title}{/if}</p>
	{#key data.lesson.slug}<iframe title="Lesson: {data.lesson.title}" src="/lesson-player/index.html#{data.lesson.slug}" allow="screen-wake-lock"></iframe>{/key}
	<p class="origin"><b>From:</b> {data.lesson.from}<br /><b>Mostly for:</b> {data.lesson.for}</p>
	<div class="do">
		{#if data.course?.testHref}<a class="btn btn-primary" href={data.course.testHref}>Take a test <Icon name="arrow" size={18} /></a>{/if}
		{#if data.essays}<a class="btn btn-secondary" href={essayHref(data.essays)}>{essayCount(data.essays.count)} <Icon name="write" size={18} /></a>{/if}
		{#if data.next}<a class="btn btn-secondary" href={lessonHref(data.next)}>Next: {data.next.title} <Icon name="arrow" size={18} /></a>{/if}
		<a class="btn btn-secondary" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18} /> Get 1-on-1 tutorial</a>
	</div>
</div>

<style>
	.lead a { text-decoration: underline; text-underline-offset: 3px; }
	iframe { display: block; width: 100%; max-width: 430px; height: min(74vh, 760px); min-height: 460px; margin: 0 auto; border: 0; border-radius: var(--radius-card); background: #0b1230; }
	.do { display: flex; flex-wrap: wrap; gap: 0.6rem; }
</style>
