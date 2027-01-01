/**
 * Content model. One folder per course under src/content/courses/<course>/:
 *
 *   course.json              the course manifest (identity, chapters, packs, AI context, changelog)
 *   <chapter>/<nn>-<slug>.md one file per topic (frontmatter below + the topic template in Markdown)
 *
 * Adding a course = adding a folder. Nothing in src/pages or src/layouts names a course.
 */
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const BASE = "./src/content/courses";

const changeKind = z.enum(["added", "revised", "demo", "fixed"]);

const courses = defineCollection({
  loader: glob({ pattern: "*/course.json", base: BASE, generateId: ({ entry }) => entry.split("/")[0] }),
  schema: z.object({
    title: z.string(),
    shortTitle: z.string(),
    description: z.string(),
    level: z.string(),
    /** Domain packs this course uses (diagram, math, …). The pages only load what topics actually use. */
    packs: z.array(z.string()).default([]),
    pillars: z.array(z.object({ id: z.string(), label: z.string(), chapters: z.array(z.string()) })).default([]),
    chapters: z.array(
      z.object({
        id: z.string(),
        number: z.number().int(),
        title: z.string(),
        description: z.string(),
        duration: z.string().optional(),
        tag: z.string().optional(),
      }),
    ),
    /** Context handed to the AI tutor (same role as JA.AI_OPTIONS in the old pages). */
    ai: z.object({ subject: z.string(), context: z.string() }),
    onboarding: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
    /** Old page this course replaces, and its localStorage key, for progress migration and redirects. */
    legacy: z.object({ page: z.string(), storageKey: z.string() }).optional(),
    /** What changed, newest first. A topic whose `rev` goes up must have an entry here (checked by the build). */
    changelog: z
      .array(z.object({ date: z.coerce.date(), topic: z.string(), rev: z.number().int().min(1), kind: changeKind, note: z.string() }))
      .default([]),
  }),
});

const topics = defineCollection({
  loader: glob({
    pattern: "*/*/*.md",
    base: BASE,
    generateId: ({ entry, data }) => `${entry.split("/")[0]}/${String(data.id)}`,
  }),
  schema: z.object({
    /** Stable id. Kept identical to the old site so progress and AI deep links keep working. */
    id: z.string().regex(/^[a-z0-9-]+$/),
    title: z.string(),
    chapter: z.string(),
    order: z.number().int(),
    kind: z.enum(["lesson", "td", "exam"]).default("lesson"),
    /** Content revision. Bump it (and add a changelog entry) when the meaning changes; not for typos. */
    rev: z.number().int().min(1).default(1),
    updated: z.coerce.date(),
    objectives: z.array(z.string()).min(1).max(5),
    /** Official documents this topic is grounded in (file names under resources/). */
    sources: z.array(z.string()).default([]),
    duration: z.string().optional(),
    // Blocks a topic uses are computed by the Markdown pipeline and read from render().remarkPluginFrontmatter.
  }),
});

export const collections = { courses, topics };
