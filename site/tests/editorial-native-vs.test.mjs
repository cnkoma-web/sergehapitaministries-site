import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";

let source = stripTypeScriptTypes(
  await readFile(new URL("../src/lib/editorial/native.ts", import.meta.url), "utf8"),
)
  .replace(/^import .*;\s*$/gm, "")
  .replace(/\bexport\s+/g, "");

const articles = [];
const calls = { create: 0, publish: 0, confession: 0 };
const articleId = "11111111-1111-4111-8111-111111111111";
const redirect = (destination) => {
  throw Object.assign(new Error("redirect"), {
    digest: `NEXT_REDIRECT;replace;${destination};307;`,
  });
};

const db = {
  from(table) {
    const filters = [];
    const rows = () => {
      const sourceRows = table === "articles" ? articles : [];
      return sourceRows.filter((row) => filters.every(([key, value]) => row[key] === value));
    };
    const chain = {
      select() { return chain; },
      eq(key, value) { filters.push([key, value]); return chain; },
      async single() {
        const found = rows();
        return found.length === 1
          ? { data: structuredClone(found[0]), error: null }
          : { data: null, error: Error("Article introuvable") };
      },
      then(resolve, reject) {
        return Promise.resolve({ data: structuredClone(rows()), error: null }).then(resolve, reject);
      },
    };
    return chain;
  },
};

async function createArticle(form) {
  calls.create++;
  articles.push({
    id: articleId,
    type: form.get("type"),
    title: form.get("title"),
    slug: form.get("slug"),
    article_date: form.get("article_date"),
    status: "draft",
    access: "free",
    podcast_episode_id: null,
    toc_keywords: [],
    related_article_ids: [],
  });
  redirect(`/admin/publications/${articleId}`);
}

async function publishArticle(form) {
  calls.publish++;
  const article = articles.find((item) => item.id === form.get("id"));
  Object.assign(article, {
    title: form.get("title"),
    body: form.get("body"),
    status: "published",
    reading_time_minutes: 4,
    cover_url: form.get("cover_url") || null,
    cover_alt: form.get("cover_alt") || null,
    seo_keywords: String(form.get("seo_keywords") ?? "").split(", ").filter(Boolean),
  });
  redirect("/admin/publications");
}

const forbidden = async () => { throw Error("Mauvais éditeur CMS"); };
const publishConfession = async () => { calls.confession++; throw Error("Mauvais éditeur CMS"); };
const publishThroughCms = new Function(
  "withPublicationClient", "createArticle", "publishArticle", "publishRosee",
  "publishConfession", "updateRoseeEntry", "updateConfessionEntry", "computeReadingTime",
  source + ";return publishThroughCms;",
)(async (_db, operation) => operation(), createArticle, publishArticle, forbidden,
  publishConfession, forbidden, forbidden, () => 4);

const job = {
  id: "job-vs",
  type: "vs",
  article_date: "2026-12-07",
  article_id: null,
  draft: {
    type: "vs",
    article_date: "2026-12-07",
    title: "Apprends à voir à l'intérieur de toi",
    body: "<p>Corps validé.</p>",
    verse_text: null,
    verse_reference: null,
    excerpt: "Chapeau validé.",
    prayer: null,
    author_name: "Serge Hapita",
    further_verses: [],
    seo_keywords: ["vision", "foi"],
    cover_url: "https://images.example/lvs.jpg",
    cover_alt: "Un architecte contemple une maquette.",
    image_prompt: "",
    preferred_slug: "apprends-a-voir-a-linterieur-de-toi",
  },
};

test("La Vie Supérieure utilise le CMS existant et une reprise ne crée aucun doublon", async () => {
  const first = await publishThroughCms(db, structuredClone(job));
  assert.deepEqual(first, {
    id: articleId,
    path: "/publications/apprends-a-voir-a-linterieur-de-toi",
  });
  assert.equal(articles.length, 1);
  assert.equal(calls.create, 1);
  assert.equal(calls.confession, 0);
  assert.equal(articles[0].status, "published");

  const replay = structuredClone(job);
  replay.article_id = articleId;
  replay.draft.body = "<p>Corps validé et corrigé.</p>";
  await publishThroughCms(db, replay);

  assert.equal(articles.length, 1);
  assert.equal(calls.create, 1);
  assert.equal(calls.publish, 2);
  assert.equal(articles[0].body, "<p>Corps validé et corrigé.</p>");
  assert.equal(articles[0].slug, "apprends-a-voir-a-linterieur-de-toi");
});
