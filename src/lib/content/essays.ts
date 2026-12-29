import index from './essays.json';
import { samePlainTitle } from './lessons';

export type EssaySet = { slug: string; course_title: string; count: number; from: string };
export type EssayItem = { prompt: string; marks: number; points: [marks: number, name: string, text: string][] };
export const ESSAYS = index as EssaySet[];

export const essaysFor = (course: { name: string }): EssaySet | null => ESSAYS.find((e) => samePlainTitle(e.course_title, course.name)) ?? null;
export const essayHref = (e: Pick<EssaySet, 'slug'>) => `/essays/${e.slug}`;
export const essayData = (e: Pick<EssaySet, 'slug'>) => `/lesson-player/essays/${e.slug}.json`;
export const essayCount = (n: number) => `${n} essay question${n === 1 ? '' : 's'}`;
/** Time a written paper usually allows: 100 marks in 3 hours. */
export const examMinutes = (marks: number) => Math.round((marks * 1.8) / 5) * 5;
