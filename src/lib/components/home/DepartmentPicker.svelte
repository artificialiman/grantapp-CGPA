<script lang="ts">
	/** Faculty pills; the chosen faculty pops up its departments as cards. */
	import { CATALOG } from '$lib/catalog';
	export let facultySlug = '';
	export let departmentSlug = '';
	// General Studies belongs to every department; nobody studies it as one.
	const faculties = CATALOG.filter((f) => f.slug !== 'general-studies');
	$: faculty = faculties.find((f) => f.slug === facultySlug);
	function pick(slug: string) {
		facultySlug = slug;
		departmentSlug = '';
	}
</script>

<fieldset>
	<legend>Your faculty</legend>
	<div class="pills">
		{#each faculties as f}<button type="button" class="pill" class:strong={f.slug === facultySlug} aria-pressed={f.slug === facultySlug} on:click={() => pick(f.slug)}>{f.name}</button>{/each}
	</div>
</fieldset>
{#if faculty}
	<fieldset>
		<legend>Your department</legend>
		<div class="cards">
			{#each faculty.departments as d}<button type="button" class:on={d.slug === departmentSlug} aria-pressed={d.slug === departmentSlug} on:click={() => (departmentSlug = d.slug)}>{d.name}</button>{/each}
		</div>
	</fieldset>
{/if}

<style>
	fieldset { border: 0; min-width: 0; }
	legend { font-weight: 600; margin-bottom: 0.5rem; }
	.pills { display: flex; flex-wrap: wrap; gap: 0.45rem; }
	.cards { display: grid; gap: 0.45rem; }
	.cards button { min-height: 50px; padding: 0.55rem 1.1rem; text-align: left; border: 1px solid var(--border-2); border-radius: var(--radius-md); background: var(--surface); color: var(--text); line-height: 1.3; }
	.cards button:hover { border-color: var(--text); }
	.cards .on { background: var(--fill); color: var(--on-fill); border-color: var(--fill); }
</style>
