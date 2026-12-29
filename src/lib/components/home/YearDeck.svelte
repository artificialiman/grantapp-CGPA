<script lang="ts">
	/**
	 * A department as a stack of years, from the centre to the top of the page: the student's year in front, the others
	 * faint behind it. Hovering (or focusing) a year clears it and names its courses; a tap brings it to the front.
	 */
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { SEMESTER_LABEL } from '$lib/catalog';
	import type { Programme } from '$lib/home/programme';
	import CourseBlock from './CourseBlock.svelte';

	export let programme: Programme;

	const SAVED = 'front_year';
	let front = programme.years[0]?.year ?? 1;
	const has = (y: number) => programme.years.some((x) => x.year === y);
	$: asked = Number($page.url.searchParams.get('year'));
	$: if (asked && has(asked)) front = asked;
	$: back = programme.years.filter((y) => y.year !== front).reverse();
	$: open = programme.years.find((y) => y.year === front);

	onMount(() => {
		if (asked && has(asked)) return;
		try {
			const y = Number(localStorage.getItem(SAVED));
			if (y && has(y)) front = y;
		} catch {
			// Storage blocked: year 1 opens.
		}
	});
	function bring(y: number) {
		front = y;
		try {
			localStorage.setItem(SAVED, String(y));
		} catch {
			// Not remembered next time.
		}
	}
	/** Courses with no fixed semester are mostly the department's own core courses, so they come first. */
	const inOrder = (y: Programme['years'][number]) => [...y.semesters].sort((a, b) => (a.semester ?? 0) - (b.semester ?? 0));
	const all = (y: Programme['years'][number]) => y.semesters.flatMap((s) => s.courses);
	const about = (y: Programme['years'][number]) => `${all(y).length} courses, ${all(y).filter((c) => c.questions).length} with tests`;
</script>

{#if !open}
	<p class="empty">No courses are listed for this department yet.</p>
{:else}
	<div class="deck">
		{#each back as y, i (y.year)}
			<button type="button" class="back" style="margin-inline: {(back.length - i) * 1.6}%" on:click={() => bring(y.year)}>
				<span class="top"><span class="yr">Year {y.year}</span><span class="ab">{about(y)}</span></span>
				<span class="peek"><span>{all(y).filter((c) => !c.shared).slice(0, 4).map((c) => c.name).join(', ')}</span></span>
			</button>
		{/each}
		<section class="front" aria-label="Year {open.year}">
			<div class="top"><h2 class="yr">Year {open.year}</h2><span class="ab">{about(open)}</span></div>
			{#each inOrder(open) as s}
				<h3>{s.semester ? SEMESTER_LABEL[String(s.semester)] : 'Semester differs by university'}</h3>
				<ul>{#each s.courses as c (c.href)}<CourseBlock course={c} />{/each}</ul>
			{/each}
		</section>
	</div>
{/if}

<style>
	.deck { display: flex; flex-direction: column; }
	.top { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; }
	.yr { font-family: var(--font-display); font-size: 1.4rem; font-weight: 600; line-height: 1.2; }
	.ab { color: var(--muted); font-size: 0.95rem; }
	.back { display: block; text-align: left; border: 1px solid var(--border); border-bottom: 0; border-radius: var(--radius-card) var(--radius-card) 0 0; background: var(--surface-2); color: var(--muted); padding: 0.5rem 1.1rem 1.1rem; margin-bottom: -0.75rem; transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease; }
	.peek { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.2s ease; font-size: 1rem; line-height: 1.4; }
	.peek > span { overflow: hidden; }
	.back:focus-visible { background: var(--surface); color: var(--text); }
	.back:focus-visible .peek { grid-template-rows: 1fr; }
	@media (hover: hover) {
		.back:hover { background: var(--surface); color: var(--text); border-color: var(--text); }
		.back:hover .peek { grid-template-rows: 1fr; }
	}
	.front { position: relative; background: var(--surface); border: 1px solid var(--border-2); border-radius: var(--radius-card); box-shadow: var(--shadow); padding: 0.9rem 1.1rem 0.5rem; }
	h3 { font-family: var(--font-sans); font-size: 1rem; font-weight: 600; color: var(--muted); margin: 1rem 0 0.4rem; }
	ul { list-style: none; }
	.empty { color: var(--muted); padding: 2rem 0; }
	@media (min-width: 700px) { .front { padding: 1.1rem 1.6rem 0.75rem; } .back { padding-inline: 1.6rem; } }
</style>
