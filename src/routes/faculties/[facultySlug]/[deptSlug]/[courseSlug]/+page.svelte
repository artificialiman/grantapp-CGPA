<script lang="ts">
	import { onMount } from 'svelte';
	import { WHATSAPP_URL } from '$lib/content/contact';
	import { essayCount, essayHref } from '$lib/content/essays';
	import { lessonHref, minutes } from '$lib/content/lessons';
	import Icon from '$lib/components/shell/Icon.svelte';
	import Row from '$lib/components/shell/Row.svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	type Status = { id: number | null; masteryCount: number; enrolled: boolean };
	let status: Status | null = null;
	let adding = false;
	let problem = '';
	$: base = `/faculties/${data.facultySlug}/${data.department.slug}/${data.course.slug}`;
	$: origins = Array.from(new Set(data.lessons.map((l) => l.from)));
	$: madeFor = data.lessons[0]?.for ?? '';

	onMount(async () => {
		try {
			const q = new URLSearchParams({ faculty: data.facultySlug, department: data.department.slug, course: data.course.slug });
			const res = await fetch(`/api/course-status?${q}`);
			if (res.ok) status = await res.json();
		} catch {
			// No network: the test and the lessons still open. Adding to the record waits for a connection.
		}
	});

	async function add() {
		if (!status?.id) return;
		adding = true;
		problem = '';
		try {
			const res = await fetch('/api/enroll-course', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ course_id: status.id, semester: data.course.semester ?? 1 })
			});
			if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message);
			status = { ...status, enrolled: true };
		} catch (e) {
			problem = (e instanceof Error && e.message) || 'This course was not added. Try again with a connection.';
		} finally {
			adding = false;
		}
	}
</script>

<svelte:head><title>{data.course.name} | Grant App CGPA</title></svelte:head>

<div class="page">
	<h1>{data.course.name}</h1>
	<p class="lead">{data.department.name}, year {data.course.year}</p>

	<div class="do">
		{#if data.questions}<a class="btn btn-primary" href="{base}/quick-test">Take a test <Icon name="arrow" size={18} /></a>{/if}
		{#if data.essays}<a class="btn {data.questions ? 'btn-secondary' : 'btn-primary'}" href={essayHref(data.essays)}>{essayCount(data.essays.count)} <Icon name="write" size={18} /></a>{/if}
		<a class="btn btn-secondary" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18} /> Get 1-on-1 tutorial</a>
	</div>

	{#if data.lessons.length}
		<h2>Lessons</h2>
		<div class="list">
			{#each data.lessons as l (l.slug)}<Row href={lessonHref(l)} icon="lesson" title={l.title} sub={minutes(l.seconds)} />{/each}
		</div>
		<p class="origin"><b>Lessons from:</b> {origins.join('; ')}<br /><b>Mostly for:</b> {madeFor}</p>
	{/if}
	{#if data.questions}
		<p class="origin"><b>Test questions from:</b> general NUC-level questions, not one university<br /><b>Mostly for:</b> every university that teaches this course</p>
	{:else}
		<p class="lead">There is no objective test for this course yet. Past questions sent to the group are used to write one.</p>
	{/if}

	{#if data.materials.length}
		<h2>Free books and slides</h2>
		<ul class="free">
			{#each data.materials as m (m.href)}
				<li><a href={m.href} target="_blank" rel="noopener noreferrer">{m.title}</a><span>{m.by}{m.note ? `, ${m.note}` : ''}; {m.terms}</span></li>
			{/each}
		</ul>
		<p class="origin">These open on the publisher's own site and need a connection.</p>
	{/if}

	{#if status?.id}
		<h2>My record</h2>
		{#if status.enrolled}
			<p>This course is on <a href="/transcript">your record</a>.</p>
		{:else}
			<button type="button" class="btn btn-secondary" disabled={adding} on:click={add}>{adding ? 'Adding…' : 'Add to my record'}</button>
			{#if problem}<p class="bad" role="alert">{problem}</p>{/if}
		{/if}
		{#if status.masteryCount}<p class="more"><a href="{base}/mastery">100-day mastery</a>: 5 sets of 20 from the online bank.</p>{/if}
	{/if}
</div>

<style>
	.do { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 1rem; }
	h2 { font-size: 1.4rem; margin: 1.75rem 0 0.6rem; }
	p a { text-decoration: underline; text-underline-offset: 3px; }
	.free { list-style: none; padding: 0; margin: 0 0 0.6rem; display: grid; gap: 0.75rem; }
	.free a { font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
	.free span { display: block; font-size: 0.9rem; opacity: 0.8; }
	.more { margin-top: 0.9rem; }
	.bad { color: var(--red); margin-top: 0.5rem; }
</style>
