/**
 * Student progress v2 (browser only, by owner decision).
 *
 *   localStorage["learn:<course>:progress:v2"] = { [topicId]: { doneAt: ISO date, rev: number } }
 *
 * A topic is "updated" when its current rev (from the page's course index) is higher than the rev the student
 * finished. The first visit migrates the old page's list of finished topics (same topic ids) as "done at the
 * current rev", so nobody sees a wall of "updated" badges on day one.
 */
export type Done = { doneAt: string; rev: number };
export type Progress = Record<string, Done>;
export type CourseIndex = { course: string; legacyKey?: string; revs: Record<string, number> };

const key = (course: string) => `learn:${course}:progress:v2`;

function read(course: string): Progress | null {
  try {
    const raw = localStorage.getItem(key(course));
    return raw ? (JSON.parse(raw) as Progress) : null;
  } catch {
    return null;
  }
}

function write(course: string, p: Progress) {
  try {
    localStorage.setItem(key(course), JSON.stringify(p));
  } catch {
    /* storage full or blocked: progress just won't persist */
  }
  window.dispatchEvent(new CustomEvent("learn:progress", { detail: { course } }));
}

function migrate(index: CourseIndex): Progress {
  const out: Progress = {};
  if (!index.legacyKey) return out;
  try {
    const old = JSON.parse(localStorage.getItem(index.legacyKey) || "null") as { completed?: string[] } | null;
    const now = new Date().toISOString();
    for (const id of old?.completed ?? []) if (index.revs[id]) out[id] = { doneAt: now, rev: index.revs[id] };
  } catch {
    /* unreadable legacy state: start fresh */
  }
  return out;
}

export function load(index: CourseIndex): Progress {
  const existing = read(index.course);
  if (existing) return existing;
  const migrated = migrate(index);
  write(index.course, migrated);
  return migrated;
}

export type TopicState = "todo" | "done" | "updated";

export function stateOf(index: CourseIndex, p: Progress, topicId: string): TopicState {
  const d = p[topicId];
  if (!d) return "todo";
  return (index.revs[topicId] ?? 1) > d.rev ? "updated" : "done";
}

export function markDone(index: CourseIndex, topicId: string, done: boolean): Progress {
  const p = { ...load(index) };
  if (done) p[topicId] = { doneAt: new Date().toISOString(), rev: index.revs[topicId] ?? 1 };
  else delete p[topicId];
  write(index.course, p);
  return p;
}

export function readIndex(): CourseIndex | null {
  const el = document.getElementById("course-index");
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as CourseIndex;
  } catch {
    return null;
  }
}
