<script lang="ts">
	/**
	 * Essay practice. The student writes, then marks the answer against the marking guide point by point.
	 * Nothing is marked by machine. The draft and the marks stay on this phone and work with no network.
	 */
	import { onDestroy, onMount } from 'svelte';
	import { WHATSAPP_URL } from '$lib/content/contact';
	import { essayData, examMinutes, type EssayItem } from '$lib/content/essays';
	import { lessonHref } from '$lib/content/lessons';
	import { browserDeps, deliverReport, fileSafe, type ShareOutcome } from '$lib/offline/share';
	import { wordCount } from '$lib/offline/written';
	import { examActive } from '$lib/stores/examActive';
	import Icon from '$lib/components/shell/Icon.svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	type Saved = { text: string; got: boolean[]; marked: boolean };
	const blank = (): Saved => ({ text: '', got: [], marked: false });

	let items: EssayItem[] = [];
	let saved: Saved[] = [];
	let state: 'opening' | 'ready' | 'failed' = 'opening';
	let at: number | null = null;
	let marking = false;
	let kept = true;
	let sending = false;
	let outcome: ShareOutcome | null = null;
	let started = 0;
	let now = 0;
	let clock: ReturnType<typeof setInterval> | undefined;

	$: store = `cgpa_essays_${data.set.slug}`;
	$: q = at === null ? null : items[at];
	$: mine = at === null ? null : saved[at];
	$: score = q && mine ? marksOf(q, mine) : 0;
	$: left = q ? examMinutes(q.marks) * 60 - Math.floor((now - started) / 1000) : 0;

	const marksOf = (e: EssayItem, s: Saved) => e.points.reduce((n, p, i) => n + (s.got[i] ? p[0] : 0), 0);
	const time = (s: number) => `${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;

	async function open() {
		state = 'opening';
		try {
			const res = await fetch(essayData(data.set));
			if (!res.ok) throw new Error(String(res.status));
			items = (await res.json()).questions;
			let old: unknown = null;
			try {
				old = JSON.parse(localStorage.getItem(store) ?? 'null');
			} catch {
				kept = false;
			}
			saved = items.map((_, i) => ({ ...blank(), ...(Array.isArray(old) ? old[i] : null) }));
			state = 'ready';
		} catch {
			state = 'failed';
		}
	}
	onMount(open);

	function keep() {
		saved = [...saved];
		try {
			localStorage.setItem(store, JSON.stringify(saved));
			kept = true;
		} catch {
			kept = false;
		}
	}
	function choose(i: number) {
		at = i;
		marking = saved[i].marked;
		outcome = null;
		if (!marking) begin();
		window.scrollTo(0, 0);
	}
	function begin() {
		started = now = Date.now();
		clearInterval(clock);
		clock = setInterval(() => (now = Date.now()), 1000);
		examActive.set(true);
	}
	function stop() {
		clearInterval(clock);
		examActive.set(false);
	}
	function mark() {
		if (at === null) return;
		stop();
		marking = true;
		saved[at].marked = true;
		keep();
		window.scrollTo(0, 0);
	}
	function again() {
		if (at === null) return;
		marking = false;
		saved[at].marked = false;
		saved[at].got = [];
		keep();
		outcome = null;
		begin();
		window.scrollTo(0, 0);
	}
	function list() {
		stop();
		at = null;
		window.scrollTo(0, 0);
	}
	onDestroy(stop);

	async function send() {
		if (!q || !mine) return;
		sending = true;
		outcome = null;
		const text = [
			'GRANT APP CGPA: ESSAY FOR FEEDBACK', `Course: ${data.set.course_title}`, `Question (${q.marks} marks): ${q.prompt}`, '',
			`MY ANSWER (${wordCount(mine.text)} words)`, mine.text.trim() || '(left empty)', '',
			`MY OWN MARKING: ${score} of ${q.marks}`, ...q.points.map((p, i) => `${mine?.got[i] ? '[x]' : '[ ]'} ${p[1]} (${p[0]})`)
		].join('\r\n');
		try {
			outcome = await deliverReport(browserDeps(), { name: `${fileSafe(data.set.course_title)}_essay.txt`, text, summary: `Please read my ${data.set.course_title} essay: ${q.prompt}` });
		} catch (e) {
			outcome = { kind: 'failed', message: e instanceof Error ? e.message : 'The file could not be prepared.' };
		} finally {
			sending = false;
		}
	}
</script>

<svelte:head><title>Essays: {data.set.course_title} | Grant App CGPA</title></svelte:head>

<div class="page">
	{#if state === 'opening'}
		<p class="lead">Opening the questions…</p>
	{:else if state === 'failed'}
		<h1>{data.set.course_title}</h1>
		<p class="lead">These essay questions are not on your phone yet. Connect once and they stay.</p>
		<div class="do"><button type="button" class="btn btn-primary" on:click={open}>Try again</button>{#if data.back}<a class="btn btn-secondary" href={data.back}>Back to the course</a>{/if}</div>
	{:else if !q || !mine}
		<h1>{data.set.course_title}</h1>
		<p class="lead">Essay questions. Write your answer, then mark it with the marking guide.</p>
		<ol class="qs">
			{#each items as e, i}
				<li><button type="button" on:click={() => choose(i)}>
					<span class="ask">{e.prompt}</span>
					<span class="meta">{e.marks} marks, about {examMinutes(e.marks)} minutes{#if saved[i].marked}<b>You gave yourself {marksOf(e, saved[i])} of {e.marks}</b>{:else if saved[i].text}<b>Started, {wordCount(saved[i].text)} words</b>{/if}</span>
				</button></li>
			{/each}
		</ol>
		{#if data.lessons.length || data.back}
			<div class="do">
				{#each data.lessons.slice(0, 3) as l (l.slug)}<a class="btn btn-secondary" href={lessonHref(l)}><Icon name="lesson" size={18} /> {l.title}</a>{/each}
				{#if data.back}<a class="btn btn-secondary" href={data.back}>Back to the course</a>{/if}
			</div>
		{/if}
		<p class="origin"><b>From:</b> {data.set.from}. Questions and marking guides by Grant App.<br /><b>Mostly for:</b> every university that teaches this course</p>
	{:else}
		<div class="note"><span>{data.set.course_title}</span><span>{q.marks} marks</span></div>
		<h1 class="prompt">{q.prompt}</h1>
		{#if !marking}
			<textarea rows="14" bind:value={mine.text} on:input={keep} aria-label="Your answer" placeholder="Write here, or write on paper and mark it from the guide."></textarea>
			<p class="count"><span>{wordCount(mine.text)} words</span><span class:over={left < 0}>{time(left)} {left < 0 ? 'over' : 'left'}</span></p>
			{#if !kept}<p class="bad" role="alert">This phone is not letting the app save. Copy your answer before you leave.</p>{/if}
			<div class="do">
				<button type="button" class="btn btn-primary" on:click={mark}>Mark my answer <Icon name="arrow" size={18} /></button>
				<button type="button" class="btn btn-secondary" on:click={list}>All questions</button>
			</div>
		{:else}
			{#if mine.text.trim()}<details><summary>Your answer, {wordCount(mine.text)} words</summary><p class="mine">{mine.text}</p></details>{/if}
			<p class="total" aria-live="polite"><b>{score}</b> of {q.marks}</p>
			<p class="lead">Tick each point that your answer covers. Be strict: the examiner will be.</p>
			<ul class="guide">
				{#each q.points as p, i}
					<li><label>
						<input type="checkbox" bind:checked={mine.got[i]} on:change={keep} />
						<span><b>{p[1]}</b> <i>{p[0]} {p[0] === 1 ? 'mark' : 'marks'}</i><br />{p[2]}</span>
					</label></li>
				{/each}
			</ul>
			{#if !kept}<p class="bad" role="alert">These marks could not be saved on this phone.</p>{/if}
			<div class="do">
				{#if at !== null && at < items.length - 1}<button type="button" class="btn btn-primary" on:click={() => choose((at ?? 0) + 1)}>Next question <Icon name="arrow" size={18} /></button>{/if}
				<button type="button" class="btn btn-secondary" on:click={again}>Write it again</button>
				<button type="button" class="btn btn-secondary" on:click={list}>All questions</button>
				{#if mine.text.trim()}<button type="button" class="btn btn-secondary" disabled={sending} on:click={send}><Icon name="chat" size={18} /> {sending ? 'Preparing…' : 'Send to a tutor'}</button>{/if}
			</div>
			{#if outcome}
				<p class="sent" role="status">
					{#if outcome.kind === 'shared'}Choose WhatsApp in the list that opened, then pick the group.
					{:else if outcome.kind === 'cancelled'}Sharing was cancelled. Nothing was sent.
					{:else if outcome.kind === 'saved'}{outcome.reason} {outcome.downloaded ? 'The file is in your downloads: open the group and attach it.' : 'The file could not be saved. Copy your answer into the group.'}
					{:else}{outcome.message} Copy your answer into the group instead.{/if}
					<a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Open the WhatsApp group</a>
				</p>
			{/if}
		{/if}
	{/if}
</div>

<style>
	.do { display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 1rem 0; }
	.qs { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; }
	.qs button { width: 100%; text-align: left; padding: 1rem 1.1rem; border: 1px solid var(--border-2); border-radius: var(--radius-card); background: var(--surface); color: var(--text); }
	.qs button:hover { border-color: var(--text); }
	.ask { display: block; line-height: 1.4; font-weight: 600; }
	.meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; margin-top: 0.5rem; color: var(--muted); font-size: 0.95rem; }
	.meta b { color: var(--text); font-weight: 600; }
	.note, .count { display: flex; justify-content: space-between; gap: 1rem; color: var(--muted); }
	.count { margin: 0.4rem 0 0; font-variant-numeric: tabular-nums; }
	.over, .bad { color: var(--red); }
	.prompt { font-size: 1.35rem; line-height: 1.35; margin: 0.6rem 0 1rem; }
	textarea { width: 100%; box-sizing: border-box; padding: 0.9rem 1rem; border: 1px solid var(--border-2); border-radius: var(--radius-md); background: var(--surface); color: var(--text); font: inherit; line-height: 1.55; resize: vertical; }
	textarea:focus { outline: none; border-color: var(--text); }
	summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
	.mine { white-space: pre-wrap; line-height: 1.55; overflow-wrap: anywhere; }
	.total { color: var(--muted); margin: 0.5rem 0; }
	.total b { font-family: var(--font-display); font-size: 2.5rem; color: var(--text); }
	.guide { list-style: none; padding: 0; margin: 0; }
	.guide li { border-top: 1px solid var(--border); }
	.guide label { display: flex; gap: 0.9rem; padding: 0.9rem 0; line-height: 1.5; cursor: pointer; }
	.guide input { flex: none; width: 22px; height: 22px; margin: 0.1rem 0 0; accent-color: var(--fill); }
	.guide i { font-style: normal; color: var(--muted); }
	.sent a { text-decoration: underline; text-underline-offset: 3px; display: block; margin-top: 0.4rem; }
</style>
