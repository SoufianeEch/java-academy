/**
 * Course data helpers. Pages never name a course: everything derives from src/content/courses/<course>/.
 */
import { getCollection, getEntry, type CollectionEntry } from "astro:content";

export type Course = CollectionEntry<"courses">;
export type Topic = CollectionEntry<"topics">;

export const url = (path = "") => `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${path}`.replace(/\/+$/, "/") || "/";
export const courseUrl = (course: string) => url(`${course}/`);
export const topicUrl = (course: string, topicId: string) => url(`${course}/${topicId}/`);

export async function allCourses(): Promise<Course[]> {
  return (await getCollection("courses")).sort((a, b) => a.data.title.localeCompare(b.data.title, "fr"));
}

export async function course(id: string): Promise<Course> {
  const c = await getEntry("courses", id);
  if (!c) throw new Error(`Unknown course "${id}"`);
  return c;
}

/** Topics of a course in reading order: chapter number, then `order`. Validates chapter ids. */
export async function topicsOf(c: Course): Promise<Topic[]> {
  const chapterNumber = new Map(c.data.chapters.map((ch) => [ch.id, ch.number]));
  const topics = await getCollection("topics", (t) => t.id.startsWith(`${c.id}/`));
  for (const t of topics) {
    if (!chapterNumber.has(t.data.chapter)) throw new Error(`${t.id}: chapter "${t.data.chapter}" is not declared in ${c.id}/course.json`);
  }
  return topics.sort((a, b) => (chapterNumber.get(a.data.chapter)! - chapterNumber.get(b.data.chapter)!) || a.data.order - b.data.order);
}

export type ChapterGroup = { chapter: Course["data"]["chapters"][number]; topics: Topic[] };

export function groupByChapter(c: Course, topics: Topic[]): ChapterGroup[] {
  return c.data.chapters
    .slice()
    .sort((a, b) => a.number - b.number)
    .map((chapter) => ({ chapter, topics: topics.filter((t) => t.data.chapter === chapter.id) }))
    .filter((g) => g.topics.length > 0);
}

/** Client-side index: topic id → rev, plus the legacy storage key for progress migration. */
export function courseIndex(c: Course, topics: Topic[]) {
  return {
    course: c.id,
    legacyKey: c.data.legacy?.storageKey,
    revs: Object.fromEntries(topics.map((t) => [t.data.id, t.data.rev])),
  };
}

/** Build-time rule: a topic above rev 1 must explain its changes in the course changelog. */
export function checkChangelog(c: Course, topics: Topic[]) {
  for (const t of topics) {
    if (t.data.rev > 1 && !c.data.changelog.some((e) => e.topic === t.data.id && e.rev === t.data.rev)) {
      throw new Error(`${t.id} is at rev ${t.data.rev} but ${c.id}/course.json has no changelog entry for that rev`);
    }
  }
}

export const frDate = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
