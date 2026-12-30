<script lang="ts">
	// The message sent from the control centre (grantappai.online/admin), if there is one for this app. Asked for when the app is opened or
	// come back to, at most every ten minutes. No answer, no message: nothing waits for it.
	import { onMount } from 'svelte';
	export let app: string;
	export let hidden = false;
	type Notice = { text: string; level: 'info' | 'warn'; at: number };
	const SERVER = 'https://zwimeecflbuqlnqabziw.supabase.co/functions/v1/hub?lite=1';
	let notice: Notice | null = null;
	let asked = 0;
	const closed = () => { try { return Number(localStorage.getItem('hub-notice') || 0); } catch { return 0; } };
	async function ask() {
		if (document.visibilityState !== 'visible' || !navigator.onLine || Date.now() - asked < 600_000) return;
		asked = Date.now();
		try {
			const res = await fetch(SERVER, { credentials: 'omit' });
			if (!res.ok) return;
			const { notices } = (await res.json()) as { notices: Record<string, Notice> };
			const n = [notices[app], notices.all].filter(Boolean).sort((a, b) => b.at - a.at)[0];
			notice = n && n.at > closed() ? n : null;
		} catch { /* no answer */ }
	}
	function close() { try { if (notice) localStorage.setItem('hub-notice', String(notice.at)); } catch { /* it shows again next time */ } notice = null; }
	onMount(() => { void ask(); document.addEventListener('visibilitychange', ask); return () => document.removeEventListener('visibilitychange', ask); });
</script>

{#if notice && !hidden}
	<div class="hub-notice" class:warn={notice.level === 'warn'} role="status"><p>{notice.text}</p><button type="button" on:click={close}>Close</button></div>
{/if}

<style>
	.hub-notice { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.7rem clamp(1rem, 4vw, 1.75rem); background: #f6ecdc; color: #1c1512; }
	.warn { background: #ffb59f; }
	p { margin: 0; color: inherit; font-size: 0.98rem; font-weight: 500; line-height: 1.45; overflow-wrap: anywhere; }
	button { flex: none; min-height: 44px; padding: 0 0.9rem; border: 1px solid rgba(28, 21, 18, 0.35); border-radius: 0.55rem; background: none; color: inherit; font: inherit; cursor: pointer; }
</style>
