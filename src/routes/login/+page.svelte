<script lang="ts">
	// Auth is frozen for testing and demos (src/lib/auth/freeze.ts): the form is for show. Nothing is sent
	// anywhere and no entry is checked; the button is an ordinary link.
	let email = '';
	let password = '';
</script>

<svelte:head><title>Sign in | Grant App CGPA</title></svelte:head>

<div class="alone">
	<img class="lt" src="/brand/cap-navy.webp" alt="Grant App CGPA" width="64" height="71" /><img class="dk" src="/brand/cap-cream.webp" alt="Grant App CGPA" width="64" height="71" />
	<h1>Sign in</h1>
	<form on:submit|preventDefault>
		<label>Email <input type="email" bind:value={email} autocomplete="email" /></label>
		<label>Password <input type="password" bind:value={password} autocomplete="current-password" /></label>
		<a href="/dashboard" class="btn btn-primary" data-sveltekit-reload>Sign in</a>
	</form>
	<p class="other">New here? <a href="/signup">Create your account</a></p>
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
</style>
