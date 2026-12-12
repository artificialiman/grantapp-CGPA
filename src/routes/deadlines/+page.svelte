<script lang="ts">
	// Opportunity deadlines relayed from the static feed (static/feeds/deadlines.json).
	// CGPA shows dates and links out; listing and matching belong to the sister app
	// (INVARIANTS #10). Nothing on this page needs the network once the app is installed.
	// All visible wording is a placeholder: COPY: IMAN.
	import { onMount } from 'svelte';
	import { readFeed, readState, ICS_URL } from '$lib/notify/state';
	import { enableReminders, savePrefs, support, checkNow, type Support } from '$lib/notify/client';
	import {
		ALL_LEVELS,
		DEFAULT_PREFS,
		daysBetween,
		lagosToday,
		upcoming,
		whatsappShare,
		type Access,
		type Feed,
		type FeedItem,
		type Level,
		type Prefs
	} from '$lib/notify/schedule';

	const LEVEL_LABEL: Record<Level, string> = {
		ug: 'Undergraduate',
		pg: "Master's",
		phd: 'PhD',
		fel: 'Fellowship',
		int: 'Internship',
		ent: 'Enterprise'
	};
	const ACCESS_LABEL: Record<Access, string> = {
		open: 'Open to Nigerians',
		route: 'Nigerian route differs',
		check: 'Confirm eligibility'
	};

	let feed: Feed | null = null;
	let prefs: Prefs = { ...DEFAULT_PREFS };
	let sup: Support = { notifications: false, periodicSync: false, permission: 'unsupported' };
	let loaded = false;
	let busy = false;
	let origin = '';
	const today = lagosToday();

	$: items = feed ? upcoming(feed, prefs, today) : [];

	onMount(async () => {
		origin = location.origin;
		sup = support();
		[feed, { prefs }] = await Promise.all([readFeed(), readState()]);
		loaded = true;
	});

	async function turnOn() {
		busy = true;
		const result = await enableReminders({ ...prefs, enabled: true });
		prefs = { ...prefs, enabled: result === 'granted' };
		sup = support();
		busy = false;
	}

	async function turnOff() {
		prefs = { ...prefs, enabled: false };
		await savePrefs(prefs);
	}

	async function toggleLevel(level: Level) {
		const has = prefs.levels.includes(level);
		const levels = has ? prefs.levels.filter((l) => l !== level) : [...prefs.levels, level];
		prefs = { ...prefs, levels: levels.length ? levels : [level] };
		await savePrefs(prefs);
		if (prefs.enabled) await checkNow();
	}

	async function toggleCheckRows() {
		const access: Access[] = prefs.access.includes('check') ? ['open', 'route'] : ['open', 'route', 'check'];
		prefs = { ...prefs, access };
		await savePrefs(prefs);
	}

	function when(item: FeedItem): string {
		if (!item.d) return 'Dates vary';
		const left = daysBetween(today, item.d);
		const d = new Date(item.d + 'T00:00:00Z');
		const label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
		return left === 0 ? `${label} · today` : `${label} · ${left} day${left === 1 ? '' : 's'}`;
	}

	function urgent(item: FeedItem): boolean {
		return !!item.d && daysBetween(today, item.d) <= 7;
	}
</script>

<svelte:head><title>Deadlines · Grant CGPA</title></svelte:head>

<div class="wrap">
	<h1 class="page-title">Deadlines</h1>
	<p class="page-intro">
		Scholarships, fellowships and internships Nigerian students can apply for.
		{#if feed}Dates checked {new Date(feed.checked + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}.{/if}
		Always apply on the official page.
	</p>

	<section class="panel" aria-label="Reminders">
		<div class="panel-row">
			<div>
				<div class="panel-title">Reminders</div>
				<p class="panel-sub">
					{#if !loaded}
						…
					{:else if !sup.notifications}
						This browser cannot show reminders. Use the calendar file instead.
					{:else if sup.permission === 'denied'}
						Notifications are blocked for this site in your browser settings.
					{:else if prefs.enabled}
						On: 30, 7 and 1 day before each deadline{sup.periodicSync ? ', even when the app is closed' : ', checked when you open the app'}.
					{:else}
						Off. Nothing is sent until you turn this on.
					{/if}
				</p>
			</div>
			{#if sup.notifications && sup.permission !== 'denied'}
				{#if prefs.enabled}
					<button class="btn btn-ghost" on:click={turnOff}>Turn off</button>
				{:else}
					<button class="btn" disabled={busy} on:click={turnOn}>Turn on</button>
				{/if}
			{/if}
		</div>

		<div class="chips" role="group" aria-label="Levels">
			{#each ALL_LEVELS as level}
				<button
					class="chip"
					class:on={prefs.levels.includes(level)}
					aria-pressed={prefs.levels.includes(level)}
					on:click={() => toggleLevel(level)}>{LEVEL_LABEL[level]}</button
				>
			{/each}
			<button class="chip" class:on={prefs.access.includes('check')} aria-pressed={prefs.access.includes('check')} on:click={toggleCheckRows}
				>Include “confirm eligibility”</button
			>
		</div>

		<a class="ics" href={ICS_URL} download="scholarship-deadlines.ics">
			Add every deadline to my phone calendar
			<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
				><path d="M7 3v2M17 3v2M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg
			>
		</a>
		<p class="panel-sub small">The calendar file carries its own alarms (7 days and 1 day before), so it works on any phone, with no data.</p>
	</section>

	{#if loaded && !feed}
		<p class="empty">The deadline list is not on this phone yet. Open the app once with data and it will stay available offline.</p>
	{:else if loaded && items.length === 0}
		<p class="empty">No upcoming deadlines match these levels.</p>
	{/if}

	<ul class="list">
		{#each items as item (item.id)}
			<li id={item.id} class="row" class:urgent={urgent(item)}>
				<div class="when">{when(item)}</div>
				<div class="what">
					<div class="name">{item.n}</div>
					<div class="route">{item.r}{item.dn ? ` · ${item.dn}` : ''}</div>
					<div class="meta">
						<span class="tag tag-{item.a}">{ACCESS_LABEL[item.a]}</span>
						<span class="levels">{item.l.map((l) => LEVEL_LABEL[l]).join(' · ')}</span>
					</div>
				</div>
				<div class="actions">
					{#if item.u}<a href={item.u} target="_blank" rel="noopener noreferrer">Official page</a>{/if}
					<a href={whatsappShare(item, origin)} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
				</div>
			</li>
		{/each}
	</ul>
</div>

<style>
	.wrap {
		max-width: 760px;
		margin: 0 auto;
		padding: 2rem 1rem calc(2rem + env(safe-area-inset-bottom));
	}
	.page-title {
		font-size: clamp(1.75rem, 4vw, 2.25rem);
		letter-spacing: -0.03em;
		margin-bottom: 0.4rem;
	}
	.page-intro {
		color: var(--muted);
		margin-bottom: 1.5rem;
	}
	.panel {
		background: var(--surface);
		border: 1px solid var(--border-2);
		border-radius: var(--radius-card);
		padding: 1rem 1.1rem;
		margin-bottom: 1.5rem;
	}
	.panel-row {
		display: flex;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
	}
	.panel-title {
		font-family: var(--font-display);
		font-weight: 700;
	}
	.panel-sub {
		color: var(--muted);
		font-size: 0.85rem;
		margin: 0.2rem 0 0;
	}
	.panel-sub.small {
		font-size: 0.78rem;
	}
	.btn {
		min-height: 44px;
		min-width: 44px;
		padding: 0 1rem;
		border-radius: var(--radius-md);
		border: 1px solid var(--border-2);
		background: var(--surface-2);
		color: var(--text);
		font: inherit;
		white-space: nowrap;
		cursor: pointer;
	}
	.btn:hover {
		border-color: var(--accent);
	}
	.btn-ghost {
		background: none;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.9rem 0;
	}
	.chip {
		min-height: 36px;
		padding: 0 0.8rem;
		border-radius: var(--radius-full);
		border: 1px solid var(--border-2);
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.chip.on {
		color: var(--text);
		border-color: var(--accent);
		background: var(--accent-dim);
	}
	.ics {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 44px;
		color: var(--text);
		font-size: 0.9rem;
	}
	.ics svg {
		color: var(--muted);
		transition: color 0.2s ease, transform 0.2s ease;
	}
	.ics:hover svg {
		color: var(--accent);
		transform: translateX(2px);
	}
	.empty {
		color: var(--muted);
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.6rem;
	}
	.row {
		display: grid;
		grid-template-columns: 11.5rem 1fr auto;
		gap: 0.9rem;
		padding: 0.9rem 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-card);
		scroll-margin-top: 5rem;
	}
	.row:target {
		border-color: var(--accent);
		box-shadow: 0 0 20px var(--accent-glow);
	}
	.row.urgent .when {
		color: var(--accent);
	}
	.when {
		font-family: var(--font-mono);
		font-size: 0.8rem;
		color: var(--muted);
	}
	.name {
		font-weight: 600;
	}
	.route {
		color: var(--muted);
		font-size: 0.85rem;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
		margin-top: 0.35rem;
		font-size: 0.75rem;
		color: var(--muted);
	}
	.tag {
		border: 1px solid currentColor;
		border-radius: var(--radius-full);
		padding: 0 0.5rem;
	}
	.tag-open {
		color: var(--green);
	}
	.tag-route {
		color: var(--accent);
	}
	.tag-check {
		color: var(--muted);
	}
	.actions {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font-size: 0.8rem;
		text-align: right;
	}
	.actions a {
		color: var(--muted);
	}
	.actions a:hover {
		color: var(--text);
	}
	@media (max-width: 600px) {
		.row {
			grid-template-columns: 1fr;
			gap: 0.4rem;
		}
		.actions {
			flex-direction: row;
			gap: 1rem;
			text-align: left;
		}
		.panel-row {
			align-items: flex-start;
		}
	}
</style>
