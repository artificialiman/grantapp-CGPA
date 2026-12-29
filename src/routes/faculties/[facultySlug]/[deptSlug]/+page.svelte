<script lang="ts">
	import type { PageData } from './$types';
	import YearDeck from '$lib/components/home/YearDeck.svelte';

	export let data: PageData;

	let activeYear = data.years[0]?.year ?? 1;

	let showAddForm = false;
	let newCourseName = '';
	let newCourseCode = '';
	let newCourseKind: 'core' | 'elective' | 'extra_credit' = 'elective';
	let newCourseYear = activeYear;
	let submitting = false;
	let submitMessage = '';

	async function submitCourse() {
		if (!newCourseName.trim()) return;
		submitting = true;
		submitMessage = '';
		try {
			const res = await fetch('/api/submit-course', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					faculty_slug: data.faculty.slug,
					dept_slug: data.department.slug,
					year: newCourseYear,
					name: newCourseName,
					code: newCourseCode || undefined,
					kind: newCourseKind
				})
			});
			const body = await res.json();
			if (!res.ok) throw new Error(body.message ?? 'Failed to submit');
			submitMessage = body.message;
			newCourseName = '';
			newCourseCode = '';
		} catch (e) {
			submitMessage = e instanceof Error ? e.message : 'Failed to submit';
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head><title>{data.department.name} | Grant App CGPA</title></svelte:head>

<div class="page">
	<h1>{data.department.name}</h1>
	<p class="lead">{data.faculty.name}</p>
	{#key data.department.slug}<YearDeck programme={data.programme} />{/key}

	{#if !showAddForm}
		<button class="btn btn-secondary" on:click={() => { showAddForm = true; newCourseYear = activeYear; }}>
			Don't see your course? Add it
		</button>
	{:else}
		<form class="add-course-form" on:submit|preventDefault={submitCourse}>
			<h2 class="form-title">Add a course</h2>
			<p class="form-note">Submitted courses need admin approval before they show up here.</p>

			<label>
				Course name
				<input type="text" bind:value={newCourseName} required />
			</label>
			<label>
				Course code (optional)
				<input type="text" bind:value={newCourseCode} />
			</label>
			<label>
				Year
				<select bind:value={newCourseYear}>
					{#each Array(7) as _, i}
						<option value={i + 1}>Year {i + 1}</option>
					{/each}
				</select>
			</label>
			<label>
				Type
				<select bind:value={newCourseKind}>
					<option value="core">Core</option>
					<option value="elective">Elective</option>
					<option value="extra_credit">Extra credit</option>
				</select>
			</label>

			<div class="form-actions">
				<button type="submit" class="btn btn-primary" disabled={submitting}>
					{submitting ? 'Submitting…' : 'Submit'}
				</button>
				<button type="button" class="btn btn-secondary" on:click={() => (showAddForm = false)}>Cancel</button>
			</div>

			{#if submitMessage}
				<p class="submit-message">{submitMessage}</p>
			{/if}
		</form>
	{/if}
</div>

<style>
	h1, .lead { text-align: center; }
	.page > .btn { margin-top: 1.25rem; }
	.add-course-form {
		margin-top: 1rem;
		padding: 1.25rem;
		border-radius: var(--radius-card);
		background: var(--surface);
		border: 1px solid var(--border);
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.form-title {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 1.1rem;
	}

	.form-note {
		font-size: 0.95rem;
		color: var(--muted);
		margin: -0.4rem 0 0.2rem;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font-size: 0.95rem;
		color: var(--muted);
	}

	input,
	select {
		padding: 0.5rem 0.7rem;
		border-radius: var(--radius-md);
		border: 1px solid var(--border-2);
		background: var(--bg);
		color: var(--text);
		font-size: 0.9rem;
	}

	.form-actions {
		display: flex;
		gap: 0.6rem;
	}

	.submit-message {
		font-size: 0.95rem;
		color: var(--muted);
	}

</style>
