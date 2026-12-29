<script lang="ts">
	// Opportunity deadlines relayed from the static feed (static/feeds/deadlines.json).
	// CGPA shows dates and links out; listing and matching belong to the sister app
	// (INVARIANTS #10). Nothing on this page needs the network once the app is installed.
	// All visible wording is a placeholder: COPY: IMAN.
	import { onMount } from 'svelte';
	import Icon from '$lib/components/shell/Icon.svelte';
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
		return left === 0 ? `${label} (today)` : `${label} (${left} day${left === 1 ? '' : 's'} left)`;
	}

	function urgent(item: FeedItem): boolean {
		return !!item.d && daysBetween(today, item.d) <= 7;
	}
</script>

<svelte:head><title>Deadlines | Grant App CGPA</title></svelte:head>

<div class="page">
	<h1>Deadlines</h1>
	<p class="lead">
		Scholarships, fellowships and internships Nigerian students can apply for.
		{#if feed}Dates checked {new Date(feed.checked + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}.{/if}
		Apply only on the official page.
	</p>

	<section class="panel" aria-label="Reminders">
		<div class="top">
			<p>
				<b>Reminders</b>
				<span role="status">
					{#if !loaded}…
					{:else if !sup.notifications}This browser cannot show reminders. The calendar file works instead.
					{:else if sup.permission === 'denied'}Notifications are blocked for this site in your browser settings.
					{:else if prefs.enabled}On: 30, 7 and 1 day before each deadline{sup.periodicSync ? ', also when the app is closed' : ', checked when you open the app'}.
					{:else}Off.{/if}
				</span>
			</p>
			{#if sup.notifications && sup.permission !== 'denied'}
				{#if prefs.enabled}<button type="button" class="btn btn-secondary" on:click={turnOff}>Turn off</button>
				{:else}<button type="button" class="btn btn-primary" disabled={busy} on:click={turnOn}>Turn on</button>{/if}
			{/if}
		</div>
		<div class="pills" role="group" aria-label="Show">
			{#each ALL_LEVELS as level}<button type="button" class="pill" class:strong={prefs.levels.includes(level)} aria-pressed={prefs.levels.includes(level)} on:click={() => toggleLevel(level)}>{LEVEL_LABEL[level]}</button>{/each}
			<button type="button" class="pill" class:strong={prefs.access.includes('check')} aria-pressed={prefs.access.includes('check')} on:click={toggleCheckRows}>Eligibility not confirmed</button>
		</div>
		<a class="btn btn-secondary" href={ICS_URL} download="scholarship-deadlines.ics">Add all to my phone calendar <Icon name="arrow" size={18} /></a>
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
					<div class="route">{item.r}{item.dn ? `. ${item.dn}` : ''}</div>
					<div class="meta">
						{#if item.s === 'typical' && !/expected/i.test(item.dn ?? '')}<span>Expected date, not announced</span>{/if}
						<span class="tag-{item.a}">{ACCESS_LABEL[item.a]}</span>
						<span class="levels">{item.l.map((l) => LEVEL_LABEL[l]).join(', ')}</span>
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
	.panel { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-card); padding: 1rem 1.1rem; margin-bottom: 1.5rem; }
	.top { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
	.top b { display: block; }
	.top span { color: var(--muted); }
	.pills { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 1rem 0; }
	.empty { color: var(--muted); }
	.list { list-style: none; padding: 0.25rem 1.1rem; }
	.row { padding: 1rem 0; border-top: 1px solid var(--border); scroll-margin-top: 1rem; }
	.row:first-child { border-top: 0; }
	.row:target .name { color: var(--accent); }
	.when { color: var(--muted); font-weight: 600; }
	.urgent .when { color: var(--accent); }
	.name { font-weight: 600; font-size: 1.15rem; line-height: 1.3; }
	.route, .meta { color: var(--muted); line-height: 1.4; }
	.meta { display: flex; flex-wrap: wrap; gap: 0 0.9rem; }
	.tag-open { color: var(--green); }
	.actions { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
	.actions a { display: inline-flex; align-items: center; min-height: 44px; text-decoration: underline; text-underline-offset: 3px; }
</style>
