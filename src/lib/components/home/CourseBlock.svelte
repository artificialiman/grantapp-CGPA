<script lang="ts">
	/** One course: each thing in it is a pill that opens it, with the tutorial button beside the name. */
	import { WHATSAPP_URL } from '$lib/content/contact';
	import { essayCount, essayHref, essaysFor } from '$lib/content/essays';
	import { lessonHref, lessonsFor } from '$lib/content/lessons';
	import type { HomeCourse } from '$lib/home/programme';
	import Icon from '$lib/components/shell/Icon.svelte';

	export let course: HomeCourse;
	const FIRST = 4;
	let more = false;
	$: lessons = lessonsFor(course);
	$: essays = essaysFor(course);
	$: shown = more || lessons.length <= FIRST + 1 ? lessons : lessons.slice(0, FIRST);
</script>

<li>
	<div class="head">
		<a class="name" href={course.href}>{course.name}</a>
		<a class="tutor" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="Get a 1-on-1 tutorial for {course.name}, on WhatsApp"><Icon name="chat" size={17} /> Get 1-on-1 tutorial</a>
	</div>
	<div class="pills">
		{#if course.questions}<a class="pill strong" href={course.testHref}>Test, {course.questions} questions</a>{/if}
		{#if essays}<a class="pill" href={essayHref(essays)}>{essayCount(essays.count)}</a>{/if}
		{#each shown as l (l.slug)}<a class="pill" href={lessonHref(l)}>{l.title}</a>{/each}
		{#if shown.length < lessons.length}<button type="button" class="pill" on:click={() => (more = true)}>{lessons.length - shown.length} more topics</button>{/if}
		{#if !course.questions && !lessons.length && !essays}<span class="none">No test or lesson yet</span>{/if}
	</div>
</li>

<style>
	li { padding: 0.9rem 0; border-top: 1px solid var(--border); }
	.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem; }
	.name { font-weight: 600; line-height: 1.3; padding: 0.3rem 0; overflow-wrap: anywhere; }
	.name:hover { text-decoration: underline; text-underline-offset: 3px; }
	.tutor { flex: none; display: inline-flex; align-items: center; gap: 0.35rem; min-height: 36px; color: var(--muted); font-size: 0.95rem; white-space: nowrap; }
	.tutor:hover { color: var(--text); }
	.pills { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.4rem; }
	.none { color: var(--muted); font-size: 0.95rem; }
</style>
