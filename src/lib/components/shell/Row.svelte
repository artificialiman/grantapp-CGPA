<script lang="ts">
	/** One line of a list: icon, name, what it holds, and where it goes. Used in every popped-up card. */
	import Icon, { type IconName } from './Icon.svelte';
	export let href: string;
	export let icon: IconName;
	export let title: string;
	export let sub = '';
	export let end = '';
	const out = href.startsWith('http');
</script>

<a {href} class="row" target={out ? '_blank' : undefined} rel={out ? 'noopener noreferrer' : undefined} on:click>
	<span class="dot"><Icon name={icon} /></span>
	<span class="txt"><span class="t">{title}</span>{#if sub}<span class="s">{sub}</span>{/if}</span>
	{#if end}<span class="end">{end}</span>{/if}
	<Icon name="arrow" size={18} />
</a>

<style>
	.row { display: flex; align-items: center; gap: 0.85rem; padding: 0.6rem 0.75rem; min-height: 60px; border-radius: var(--radius-md); transition: background 0.15s ease; }
	.row > :global(.ic) { color: var(--dim); transition: transform 0.18s ease, color 0.18s ease; }
	.row:hover, .row:focus-visible { background: var(--surface-2); }
	.row:hover > :global(.ic) { transform: translateX(3px); color: var(--text); }
	.dot { width: 40px; height: 40px; flex: none; display: grid; place-items: center; border-radius: 50%; background: var(--surface-2); }
	.row:hover .dot { background: var(--surface); }
	.txt { min-width: 0; flex: 1; display: flex; flex-direction: column; line-height: 1.3; }
	.t { font-weight: 600; overflow-wrap: anywhere; }
	.s { color: var(--muted); font-size: 0.95rem; }
	.end { font-weight: 600; font-variant-numeric: tabular-nums; }
</style>
