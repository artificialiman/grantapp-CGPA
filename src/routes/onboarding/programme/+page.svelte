<script lang="ts">
	import { rememberProgramme } from '$lib/auth/freeze';
	import DepartmentPicker from '$lib/components/home/DepartmentPicker.svelte';
	// Auth is frozen (src/lib/auth/freeze.ts): the choice is kept in this browser only.
	let facultySlug = '';
	let departmentSlug = '';
</script>

<svelte:head><title>Your department | Grant App CGPA</title></svelte:head>

<div class="alone">
	<img class="lt" src="/brand/cap-navy.webp" alt="Grant App CGPA" width="64" height="71" /><img class="dk" src="/brand/cap-cream.webp" alt="Grant App CGPA" width="64" height="71" />
	<h1>What do you study?</h1>
	<form on:submit|preventDefault>
		<DepartmentPicker bind:facultySlug bind:departmentSlug />
		<p class="hint">You choose once. The app is built from it.</p>
		{#if departmentSlug}<a href="/dashboard" class="btn btn-primary" data-sveltekit-reload on:click={() => rememberProgramme(facultySlug, departmentSlug)}>Continue</a>{/if}
	</form>
</div>

<style>
	.alone { max-width: 460px; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
	img { display: block; margin-bottom: 1.25rem; }
	.dk { display: none; }
	:global([data-theme='dark']) .lt { display: none; }
	:global([data-theme='dark']) .dk { display: block; }
	h1 { font-size: clamp(2rem, 7vw, 2.6rem); margin-bottom: 1.5rem; }
	form { display: grid; gap: 1.25rem; }
	.btn { width: 100%; min-height: 52px; }
	.hint { color: var(--muted); }
</style>
