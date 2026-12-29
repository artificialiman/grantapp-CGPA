<script lang="ts" context="module">
	const PATHS = {
		home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
		test: 'M9 5h10M9 12h10M9 19h10M4 5l1 1 1.500-2M4 12l1 1 1.500-2M4 19l1 1 1.500-2',
		write: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3M12 20h8',
		lesson: 'M4 5h16v11H4zM10 8.500v4l3.500-2zM8 20h8',
		course: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
		results: 'M5 20V11M12 20V4M19 20v-6',
		cgpa: 'M12 5L2 10l10 5 10-5zM6 12.500V17c3 2.700 9 2.700 12 0v-4.500',
		more: 'M5 12h.01M12 12h.01M19 12h.01',
		search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
		arrow: 'M5 12h14M13 6l6 6-6 6',
		up: 'M12 19V5M6 11l6-6 6 6',
		settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
		person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 20a7 7 0 0 1 14 0',
		close: 'M6 6l12 12M18 6L6 18',
		menu: 'M4 8h16M4 16h16',
		sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19',
		moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z',
		chat: 'M4 20l1.500-4A8 8 0 1 1 8.500 19z',
		upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
		out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
		check: 'M5 12.500l4.500 4.500L19 7.500',
		grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'
	};
	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	export let name: IconName;
	export let size = 20;
</script>

<svg class="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={name === 'more' ? 3 : 1.7} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>

<style>
	svg { flex: none; display: block; }
</style>
