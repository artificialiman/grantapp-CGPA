import { writable } from 'svelte/store';
import type { Card } from '$lib/home/navigator';

export type Said = { me: string; text: string; cards: Card[] };
/** The conversation with the chat bar. Kept while the app is open, never sent or stored. */
export const thread = writable<Said[]>([]);
export const chatOpen = writable(false);
