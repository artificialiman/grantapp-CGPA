<script lang="ts">
	import { rememberFirstName, rememberProgramme } from '$lib/auth/freeze';
	import DepartmentPicker from '$lib/components/home/DepartmentPicker.svelte';

	// Auth is frozen for testing and demos (src/lib/auth/freeze.ts): nothing is sent anywhere and no entry is
	// checked, so the button is an ordinary link. The next page is the student's own department.
	let fullName = '';
	let email = '';
	let password = '';
	let facultySlug = '';
	let departmentSlug = '';
	function remember() {
		rememberFirstName(fullName);
		if (departmentSlug) rememberProgramme(facultySlug, departmentSlug);
	}
</script>

<svelte:head><title>Create your account | Grant App CGPA</title></svelte:head>

<div class="alone">
	<img class="lt" src="/brand/cap-navy.webp" alt="Grant App CGPA" width="64" height="71" /><img class="dk" src="/brand/cap-cream.webp" alt="Grant App CGPA" width="64" height="71" />
	<h1>Create your account</h1>
	<form on:submit|preventDefault>
		<label>Full name <input type="text" bind:value={fullName} autocomplete="name" /></label>
		<label>Email <input type="email" bind:value={email} autocomplete="email" /></label>
		<label>Password <input type="password" bind:value={password} autocomplete="new-password" /></label>
		<DepartmentPicker bind:facultySlug bind:departmentSlug />
		<p class="hint">You choose your department once.</p>
		<a href={departmentSlug ? '/dashboard' : '/onboarding/programme'} class="btn btn-primary" data-sveltekit-reload on:click={remember}>Create account</a>
	</form>
	<p class="other">Already have an account? <a href="/login">Sign in</a></p>
</div>

<style>
	.alone { max-width: 460px; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
	img { display: block; margin-bottom: 1.25rem; }
	.dk { display: none; }
	:global([data-theme='dark']) .lt { display: none; }
	:global([data-theme='dark']) .dk { display: block; }
	h1 { font-size: clamp(2rem, 7vw, 2.6rem); margin-bottom: 1.5rem; }
	form { display: grid; gap: 1.25rem; }
	label { display: grid; gap: 0.35rem; font-weight: 600; }
	input { font-weight: 400; width: 100%; }
	.btn { width: 100%; min-height: 52px; }
	.other { margin-top: 1.5rem; color: var(--muted); }
	.other a { color: var(--text); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
	.hint { color: var(--muted); }
</style>
