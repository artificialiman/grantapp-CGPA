<script lang="ts">
	// A test that runs entirely on the phone: questions come from a stored pack, grading uses the
	// same scoring function as the server, and the answers and explanations are shown once, after
	// the whole test (DECISIONS 2026-10-30, latest). The finished attempt is queued and sent when
	// the phone is online and signed in.
	import { onDestroy, onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { examActive } from '$lib/stores/examActive';
	import { attemptsStore } from '$lib/offline/db';
	import { nextTest } from '$lib/offline/next';
	import { WHATSAPP_URL } from '$lib/content/contact';
	import { lessonHref, type Lesson } from '$lib/content/lessons';
	import { essayCount, essayHref, type EssaySet } from '$lib/content/essays';
	import Icon from '$lib/components/shell/Icon.svelte';
	import { loadPacks, recordAttempt, syncAttempts } from '$lib/offline/sync';
	import { gradeAnswers, type TestQuestion, type TestResult } from '$lib/offline/session';
	import { scoreAnswer } from '$lib/quiz/scoring';
	import type { Answer } from '$lib/offline/types';
	import { analyse, type Analytics } from '$lib/offline/analytics';
	import AnalyticsPanel from '$lib/components/AnalyticsPanel.svelte';
	import ShareResult from '$lib/components/ShareResult.svelte';

	export let packKey: string;
	/** The course title, as the student knows it. */
	export let title: string;
	/** Lessons of the same course, offered with the result. */
	export let lessons: Lesson[] = [];
	export let essays: EssaySet | null = null;
	export let backHref: string | null = null;

	const TEST_SIZE = 20; // same length as the online Quick Test

	let phase: 'loading' | 'missing' | 'config' | 'running' | 'review' = 'loading';
	let questions: TestQuestion[] = [];
	let poolSize = 0;
	let index = 0;
	let selected: Record<string, string | null> = {};
	let startedAt = new Date();
	let result: TestResult | null = null;
	let byId: Record<string, TestQuestion> = {};
	let saved = true;
	let analytics: Analytics | null = null;
	let finishedAt = new Date();
	let courseLabel = '';

	onMount(async () => {
		try {
			const packs = await loadPacks([packKey]);
			poolSize = packs.reduce((n, p) => n + p.questions.length, 0);
			phase = poolSize > 0 ? 'config' : 'missing';
		} catch {
			phase = 'missing';
		}
	});

	async function start() {
		const packs = await loadPacks([packKey]);
		// Unmet questions first, weak areas at the front, options in a new order (src/lib/offline/next.ts).
		const past = (await attemptsStore.getAll().catch(() => [])).filter((a) => a.course_key === packKey);
		questions = nextTest(packs, past, { count: TEST_SIZE, seed: Date.now() });
		byId = {};
		for (const q of questions) byId[q.id] = q;
		selected = {};
		index = 0;
		startedAt = new Date();
		phase = 'running';
		examActive.set(true);
		window.scrollTo(0, 0);
	}

	const letter = (i: number) => String.fromCharCode(65 + i);
	$: answered = questions.filter((q) => selected[q.id]).length;

	onDestroy(() => examActive.set(false));
	beforeNavigate((nav) => {
		if (phase === 'running' && answered && !window.confirm('Leave this test? Your answers so far are not kept.')) nav.cancel();
	});

	function choose(optionId: string) {
		selected[questions[index].id] = optionId;
		selected = { ...selected };
	}

	function move(to: number) {
		index = Math.max(0, Math.min(questions.length - 1, to));
		window.scrollTo(0, 0);
	}

	async function finish() {
		const answers: Answer[] = questions.map((q) => ({
			question_id: q.id,
			selected_option_id: selected[q.id] ?? null
		}));
		result = gradeAnswers(questions, answers, scoreAnswer);
		finishedAt = new Date();
		analytics = analyse(questions, result, (finishedAt.getTime() - startedAt.getTime()) / 1000);
		courseLabel = title;
		phase = 'review';
		examActive.set(false);
		window.scrollTo(0, 0);
		try {
			await recordAttempt(packKey, startedAt, answers);
			saved = true;
			if (navigator.onLine) syncAttempts().catch(() => {});
		} catch {
			saved = false;
		}
	}

	function optionText(q: TestQuestion, id: string | null): string {
		if (id == null) return 'Skipped';
		return q.options.find((o) => o.id === id)?.text ?? id;
	}
</script>

{#if phase === 'loading'}
	<p class="status-text">Opening your saved questions…</p>
{:else if phase === 'missing'}
	<p class="status-text">
		This course is not saved on your phone yet. Connect to the internet once and open it again.
	</p>
{:else if phase === 'config'}
	<h1>{title}</h1>
	<p class="lead">
		{Math.min(TEST_SIZE, poolSize)} questions of {poolSize}. New ones first, starting with your weak areas. Answers and explanations come at the end.
	</p>
	<p class="origin"><b>From:</b> general NUC-level questions, not one university<br /><b>Mostly for:</b> every university that teaches this course</p>
	<div class="row">
		<button type="button" class="btn btn-primary" on:click={start}>Start <Icon name="arrow" size={18} /></button>
		{#if backHref}<a class="btn btn-secondary" href={backHref}>Back to the course</a>{/if}
	</div>
{:else if phase === 'running' && questions.length > 0}
	{@const q = questions[index]}
	<div class="note"><span>{title}</span><span>{index + 1} of {questions.length}</span></div>
	<p class="ask">{q.prompt}</p>
	<div class="options" role="radiogroup" aria-label="Answers">
		{#each q.options as opt, i}
			<button type="button" role="radio" aria-checked={selected[q.id] === opt.id} class="option" class:selected={selected[q.id] === opt.id} on:click={() => choose(opt.id)}>
				<b>{letter(i)}</b><span>{opt.text}</span>
			</button>
		{/each}
	</div>
	<div class="row">
		<button type="button" class="btn btn-secondary" disabled={index === 0} on:click={() => move(index - 1)}>Back</button>
		{#if index < questions.length - 1}
			<button type="button" class="btn btn-primary" on:click={() => move(index + 1)}>{selected[q.id] ? 'Next' : 'Skip'}</button>
		{:else}
			<button type="button" class="btn btn-primary" on:click={finish}>Finish</button>
		{/if}
		{#if index < questions.length - 1 && answered === questions.length}<button type="button" class="btn btn-secondary" on:click={finish}>Finish</button>{/if}
	</div>
	<nav class="grid" aria-label="Questions">
		{#each questions as x, i}
			<button type="button" class:done={selected[x.id]} class:now={i === index} aria-label="Question {i + 1}{selected[x.id] ? ', answered' : ''}" aria-current={i === index ? 'step' : undefined} on:click={() => move(i)}>{i + 1}</button>
		{/each}
	</nav>
{:else if phase === 'review' && result}
	<h1>{title}</h1>
	<div class="total-score">
		<span class="total-score-num">{result.correct_count}</span>
		<span class="total-score-label">/ {result.answered_count} correct</span>
	</div>
	<p class="answered-note">{result.skipped_count} skipped</p>
	{#if !saved}
		<p class="warn-note">This result could not be saved on your phone.</p>
	{/if}
	{#if lessons.length || essays}
		<p class="go">More on this course</p>
		<div class="row lift">{#if essays}<a class="pill" href={essayHref(essays)}>{essayCount(essays.count)}</a>{/if}{#each lessons as l (l.slug)}<a class="pill" href={lessonHref(l)}>{l.title}</a>{/each}</div>
	{/if}
	{#if analytics}
		<AnalyticsPanel {analytics} />
		<ShareResult {questions} {result} {analytics} {courseLabel} {finishedAt} />
	{/if}
	<ol class="review">
		{#each result.results as r}
			{@const q = byId[r.question_id]}
			<li class="review-item" class:right={r.correct} class:wrong={!r.correct && !r.skipped}>
				<p class="prompt">{q.prompt}</p>
				<p class="line"><span class="tag">Your answer</span> {optionText(q, r.selected_option_id)}</p>
				{#if !r.correct}
					<p class="line"><span class="tag">Correct answer</span> {optionText(q, r.correct_option_id)}</p>
				{/if}
				<p class="why">{r.explanation}</p>
			</li>
		{/each}
	</ol>
	<div class="results-actions">
		<button type="button" class="btn btn-primary" on:click={start}>Next test <Icon name="arrow" size={18} /></button>
		{#if backHref}<a href={backHref} class="btn btn-secondary">Back to the course</a>{/if}
		<a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" class="btn btn-secondary"><Icon name="chat" size={18} /> Get 1-on-1 tutorial</a>
	</div>
{/if}

<style>
	.status-text {
		color: var(--muted);
		font-size: 0.9rem;
		padding: 2rem 0;
		text-align: center;
	}
	.go { font-weight: 600; margin-bottom: 0.4rem; }
	.lift { margin-bottom: 1.5rem; }
	.row { display: flex; flex-wrap: wrap; gap: 0.6rem; }
	.note { display: flex; justify-content: space-between; gap: 1rem; color: var(--muted); padding: 0.5rem 0 1rem; }
	.ask { font-size: 1.3rem; line-height: 1.4; margin-bottom: 1.25rem; }
	.options { display: grid; gap: 0.6rem; margin-bottom: 1.5rem; }
	.option { display: flex; gap: 0.9rem; align-items: baseline; text-align: left; min-height: 54px; padding: 0.8rem 1.1rem; border: 1px solid var(--border-2); border-radius: var(--radius-md); background: var(--surface); color: var(--text); line-height: 1.35; }
	.option b { color: var(--muted); font-weight: 600; }
	.option:hover { border-color: var(--text); }
	.option.selected { background: var(--fill); color: var(--on-fill); border-color: var(--fill); }
	.option.selected b { color: inherit; }
	.grid { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 0.35rem; margin-top: 2rem; max-width: 480px; }
	.grid button { min-height: 40px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: none; color: var(--muted); font-size: 0.95rem; }
	.grid .done { background: var(--surface-2); color: var(--text); font-weight: 600; }
	.grid .now { border-color: var(--text); color: var(--text); }
	.prompt { line-height: 1.5; }
	.results-actions { display: flex; flex-wrap: wrap; gap: 0.6rem; }
	.total-score {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 1rem 0 0.5rem;
	}
	.total-score-num {
		font-family: var(--font-display);
		font-size: 2.5rem;
		font-weight: 700;
	}
	.total-score-label {
		color: var(--muted);
	}
	.answered-note {
		font-size: 0.875rem;
		color: var(--muted);
		margin-bottom: 1rem;
	}
	.warn-note {
		font-size: 0.95rem;
		color: var(--red);
		margin-bottom: 1rem;
	}
	.review {
		list-style: decimal inside;
		padding: 0;
		margin: 0 0 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.review-item {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		padding: 0.9rem 1rem;
	}
	.review-item.right {
		border-color: var(--green);
	}
	.review-item.wrong {
		border-color: var(--red);
	}
	.review-item .prompt {
		display: inline;
		font-size: 0.98rem;
	}
	.line {
		font-size: 0.95rem;
		margin: 0.5rem 0 0;
	}
	.tag {
		font-family: var(--font-mono);
		font-size: 0.875rem;
		color: var(--muted);
		margin-right: 0.4rem;
	}
	.why {
		font-size: 0.95rem;
		color: var(--muted);
		line-height: 1.55;
		margin: 0.6rem 0 0;
	}
</style>
