"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createPublicationClient as createClient } from "@/lib/editorial/context";
import { computeReadingTime } from "@/lib/readingTime";
import { setArticleCategories } from "@/lib/content/categories";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Lit les paires de champs Référence/Texte répétables (FurtherVersesEditor),
// envoyées comme deux listes parallèles further_verse_reference[] /
// further_verse_text[] — remplace l'ancienne syntaxe "Référence | Texte" à
// mémoriser dans une zone de texte, source d'oublis silencieux.
function readFurtherVerses(formData: FormData): { reference: string; text: string }[] {
  const refs = formData.getAll("further_verse_reference").map(String);
  const texts = formData.getAll("further_verse_text").map(String);
  const verses: { reference: string; text: string }[] = [];
  for (let i = 0; i < Math.max(refs.length, texts.length); i++) {
    const reference = (refs[i] ?? "").trim();
    const text = (texts[i] ?? "").trim();
    if (reference && text) verses.push({ reference, text });
  }
  return verses;
}

function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function createArticle(formData: FormData) {
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "Nouvel article").trim() || "Nouvel article";
  const type = String(formData.get("type") ?? "qdlb");
  if (!["qdlb", "vs", "rm"].includes(type)) return;
  const requestedSlug = slugify(String(formData.get("slug") ?? ""));

  const { data, error } = await supabase
    .from("articles")
    .insert({
      type,
      title,
      slug: requestedSlug || slugify(title) + "-" + Math.random().toString(36).slice(2, 7),
      article_date: String(formData.get("article_date") ?? "") || new Date().toISOString().slice(0, 10),
      status: "draft",
    })
    .select("id")
    .single();

  if (error || !data) return;
  revalidatePath("/admin/publications");
  redirect(`/admin/publications/${data.id}`);
}

async function saveArticle(formData: FormData, status?: "draft" | "published") {
  const supabase = await createClient();
  const id = String(formData.get("id"));
  const title = String(formData.get("title") ?? "").trim();
  if (!id || !title) return;

  const body = String(formData.get("body") ?? "").trim();
  // Modifiable depuis l'éditeur (retour du 06/09) — avant, seule la création
  // fixait la catégorie ; un article créé par erreur dans la mauvaise
  // rubrique restait bloqué. "rm" n'est jamais une valeur possible ici : cet
  // écran redirige déjà vers l'éditeur Rosée Matinale dédié pour ce type
  // (voir publications/[id]/page.tsx), qui n'appelle jamais cette fonction.
  const typeRaw = String(formData.get("type") ?? "qdlb");
  const type = typeRaw === "vs" ? "vs" : "qdlb";

  const update: Record<string, unknown> = {
    type,
    title,
    article_date: String(formData.get("article_date") ?? "") || undefined,
    excerpt: String(formData.get("excerpt") ?? "").trim() || null,
    cover_url: String(formData.get("cover_url") ?? "").trim() || null,
    cover_alt: String(formData.get("cover_alt") ?? "").trim() || null,
    author_name: String(formData.get("author_name") ?? "").trim() || null,
    seo_keywords: parseTags(String(formData.get("seo_keywords") ?? "")),
    related_article_ids: formData.getAll("related_article_ids").map(String).filter(Boolean),
    body: body || null,
    reading_time_minutes: body ? computeReadingTime(body) : null,
    // Prière & Déclaration (retour du 07/09) — champ commun aux deux types
    // depuis son extension à La Vie Supérieure, plus réservé à Que Dit la
    // Bible seul.
    prayer: String(formData.get("prayer") ?? "").trim() || null,
  };

  if (type === "qdlb") {
    update.verse_reference = String(formData.get("verse_reference") ?? "").trim() || null;
    update.verse_text = String(formData.get("verse_text") ?? "").trim() || null;
    update.further_verses = readFurtherVerses(formData);
  }
  if (type === "vs") {
    update.access = String(formData.get("access") ?? "free");
    update.toc_keywords = parseLines(String(formData.get("toc_keywords") ?? ""));
  }

  const podcastEpisodeId = await getArticlePodcastId(supabase, formData.get("podcast_episode_id"), type);
  update.podcast_episode_id = podcastEpisodeId;
  if (status) update.status = status;

  const { error: saveError } = await supabase.from("articles").update(update).eq("id", id);
  if (saveError) throw saveError;
  await syncArticlePodcastLink(supabase, id, podcastEpisodeId, type);
  await setArticleCategories(id, formData.getAll("category_ids").map(String).filter(Boolean), supabase);

  revalidatePath(`/admin/publications/${id}`);
  revalidatePath("/admin/publications");
  revalidatePath("/admin/rosee-matinale");
  revalidatePath("/publications");
  // Un changement de catégorie déplace l'article d'un hub à l'autre (retour
  // du 06/09) — les deux doivent être rafraîchis, pas seulement celui de la
  // catégorie actuelle.
  revalidatePath("/publications/que-dit-la-bible");
  revalidatePath("/publications/la-vie-superieure");
  revalidatePath("/rosee-matinale");
  revalidatePath("/");
  revalidatePath(`/publications/${slugify(title)}`, "page");
}

/** "Enregistrer" — sauvegarde sans changer le statut (reste en brouillon si
 * c'en était un, reste publié si c'en était un). Retour du 05/09 : reste sur
 * l'écran d'édition (avec confirmation, voir SavedToast) au lieu de
 * renvoyer vers la liste — le retour à la liste redevient un choix manuel
 * de Serge (lien "← Retour à la liste" déjà présent sur l'écran). */
export async function updateArticle(formData: FormData) {
  const id = String(formData.get("id"));
  await saveArticle(formData);
  redirect(`/admin/publications/${id}?saved=1`);
}

/** "Publier" / "Mettre à jour" — sauvegarde et passe (ou repasse) l'article
 * en publié. Retour du 06/09 (2e passage) : redirige vers la liste
 * seulement pour un VRAI premier "Publier" (brouillon → publié, un
 * événement qui mérite d'aller le voir apparaître dans la liste) — pas pour
 * "Mettre à jour" un article déjà publié, qui n'a pas plus de raison de
 * quitter l'écran que "Enregistrer". Avant ce correctif, les deux boutons
 * ("Enregistrer" et "Mettre à jour", tous deux visibles côte à côte une
 * fois l'article publié) redirigeaient différemment sans que leur libellé
 * ne le laisse deviner — source probable de la confusion signalée sur les
 * articles La Vie Supérieure ("Mettre à jour" pris pour le bouton de
 * sauvegarde silencieuse). */
export async function publishArticle(formData: FormData) {
  const id = String(formData.get("id"));
  const wasAlreadyPublished = String(formData.get("was_published")) === "1";
  await saveArticle(formData, "published");
  if (wasAlreadyPublished) redirect(`/admin/publications/${id}?saved=1`);
  redirect("/admin/publications");
}

export async function unpublishArticle(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id"));
  if (!id) return;
  await supabase.from("articles").update({ status: "draft" }).eq("id", id);
  revalidatePath("/admin/publications");
  revalidatePath("/publications");
}

export async function deleteArticle(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id"));
  if (!id) return;
  await supabase.from("articles").delete().eq("id", id);
  revalidatePath("/admin/publications");
  revalidatePath("/admin/rosee-matinale");
  revalidatePath("/admin/je-confesse");
  revalidatePath("/publications");
  revalidatePath("/rosee-matinale");
  revalidatePath("/publications/je-confesse-et-declare");
  revalidatePath("/");
  // Reste sur la liste d'où l'appel vient (Publications, Rosée Matinale ou
  // Je Confesse) — évite d'être renvoyé ailleurs après une suppression
  // depuis la liste.
  const redirectTo = String(formData.get("redirectTo") ?? "/admin/publications");
  redirect(redirectTo);
}

// ===== Rosée Matinale — publication rapide de l'entrée du jour =====

export async function publishRosee(formData: FormData) {
  const supabase = await createClient();
  const article_date = String(formData.get("article_date") ?? "") || new Date().toISOString().slice(0, 10);
  const verse_text = String(formData.get("verse_text") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!verse_text) redirect("/admin/rosee-matinale?error=missing-fields");

  const submittedTitle = String(formData.get("title") ?? "").trim();
  const autoTitle = `Rosée Matinale — ${new Date(article_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`;
  const podcastEpisodeId = await getArticlePodcastId(supabase, formData.get("podcast_episode_id"), "rm");
  const { data: createdArticle, error } = await supabase.from("articles").insert({
    type: "rm",
    slug: `rm-${article_date}`,
    title: submittedTitle || autoTitle,
    article_date,
    verse_text,
    body: body || null,
    cover_url: String(formData.get("cover_url") ?? "").trim() || null,
    cover_alt: String(formData.get("cover_alt") ?? "").trim() || null,
    seo_keywords: parseTags(String(formData.get("seo_keywords") ?? "")),
    access: "free",
    status: "published",
    reading_time_minutes: body ? computeReadingTime(body) : null,
    podcast_episode_id: podcastEpisodeId,
  }).select("id").single();

  if (error || !createdArticle) {
    console.error("[admin/rosee-matinale] publish failed", error);
    redirect("/admin/rosee-matinale?error=publish");
  }
  await syncArticlePodcastLink(supabase, createdArticle.id, podcastEpisodeId, "rm");
  revalidatePath("/admin/rosee-matinale");
  revalidatePath("/rosee-matinale");
  revalidatePath("/");
  revalidatePath("/publications");
  redirect("/admin/rosee-matinale?saved=published");
}

export async function updateRoseeEntry(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id"));
  const verse_text = String(formData.get("verse_text") ?? "").trim();
  if (!id || !verse_text) redirect(`/admin/rosee-matinale/${id}?error=missing-fields`);

  const body = String(formData.get("body") ?? "").trim();
  const article_date = String(formData.get("article_date") ?? "") || undefined;
  const podcastEpisodeId = await getArticlePodcastId(supabase, formData.get("podcast_episode_id"), "rm");
  const submittedTitle = String(formData.get("title") ?? "").trim();
  const autoTitle = article_date
    ? `Rosée Matinale — ${new Date(article_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`
    : undefined;

  const { error } = await supabase
    .from("articles")
    .update({
      article_date,
      title: submittedTitle || autoTitle,
      verse_text,
      body: body || null,
      cover_url: String(formData.get("cover_url") ?? "").trim() || null,
      cover_alt: String(formData.get("cover_alt") ?? "").trim() || null,
      seo_keywords: parseTags(String(formData.get("seo_keywords") ?? "")),
      status: String(formData.get("status") ?? "published"),
      reading_time_minutes: body ? computeReadingTime(body) : null,
      podcast_episode_id: podcastEpisodeId,
    })
    .eq("id", id);

  if (error) {
    console.error("[admin/rosee-matinale] update failed", error);
    redirect(`/admin/rosee-matinale/${id}?error=save`);
  }
  await syncArticlePodcastLink(supabase, id, podcastEpisodeId, "rm");
  revalidatePath("/admin/rosee-matinale");
  revalidatePath("/rosee-matinale");
  revalidatePath("/");
  revalidatePath("/publications");
  redirect(`/admin/rosee-matinale/${id}?saved=1`);
}

export async function deleteRoseeEntry(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/rosee-matinale?error=delete");

  const { error } = await supabase.from("articles").delete().eq("id", id).eq("type", "rm");
  if (error) {
    console.error("[admin/rosee-matinale] delete failed", error);
    redirect("/admin/rosee-matinale?error=delete");
  }
  revalidatePath("/admin/rosee-matinale");
  revalidatePath("/rosee-matinale");
  revalidatePath("/");
  revalidatePath("/publications");
  redirect("/admin/rosee-matinale?saved=deleted");
}

// ===== Je Confesse (Lot 4, 11/09 — corrigé le 11/09 après relecture de la
// maquette) — même principe exact que Rosée Matinale ci-dessus : publication
// rapide de l'entrée du jour + écran d'édition dédié. Le passage biblique
// d'en-tête (texte + référence) varie désormais selon chaque confession.
// La signature de clôture (Romains 10:10) reste un réglage global.
// Toujours pas de champ "Titre" (titre reconstruit depuis la date). =====

type PodcastUniverse = "qdlb" | "vs" | "rm" | "jc";

async function getArticlePodcastId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  rawValue: FormDataEntryValue | null,
  universe: PodcastUniverse
): Promise<string | null> {
  const id = String(rawValue ?? "").trim();
  if (!id) return null;

  const { data, error } = await supabase
    .from("podcast_episodes")
    .select("id")
    .eq("id", id)
    .eq("universe", universe)
    .maybeSingle();
  if (error || !data) throw error ?? new Error(`Épisode ${universe} introuvable`);
  return data.id;
}

async function syncArticlePodcastLink(
  supabase: Awaited<ReturnType<typeof createClient>>,
  articleId: string,
  podcastEpisodeId: string | null,
  universe: PodcastUniverse
) {
  const { error: detachError } = await supabase
    .from("podcast_episodes")
    .update({ linked_article_id: null })
    .eq("linked_article_id", articleId);
  if (detachError) throw detachError;

  if (!podcastEpisodeId) return;

  const { error: clearOtherArticleError } = await supabase
    .from("articles")
    .update({ podcast_episode_id: null })
    .eq("podcast_episode_id", podcastEpisodeId)
    .neq("id", articleId);
  if (clearOtherArticleError) throw clearOtherArticleError;

  const { error: linkError } = await supabase
    .from("podcast_episodes")
    .update({ linked_article_id: articleId })
    .eq("id", podcastEpisodeId)
    .eq("universe", universe);
  if (linkError) throw linkError;
}

export async function publishConfession(formData: FormData) {
  const supabase = await createClient();
  const article_date = String(formData.get("article_date") ?? "") || new Date().toISOString().slice(0, 10);
  const title = String(formData.get("title") ?? "").trim();
  const verse_reference = String(formData.get("verse_reference") ?? "").trim();
  const verse_text = String(formData.get("verse_text") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !verse_reference || !verse_text || !body) redirect("/admin/je-confesse?error=missing-fields");
  const podcastEpisodeId = await getArticlePodcastId(supabase, formData.get("podcast_episode_id"), "jc");

  const { data: createdArticle, error } = await supabase.from("articles").insert({
    type: "jc",
    slug: `jc-${article_date}`,
    title,
    article_date,
    verse_reference,
    verse_text,
    body,
    cover_url: String(formData.get("cover_url") ?? "").trim() || null,
    cover_alt: String(formData.get("cover_alt") ?? "").trim() || null,
    seo_keywords: parseTags(String(formData.get("seo_keywords") ?? "")),
    access: "free",
    status: "published",
    reading_time_minutes: computeReadingTime(body),
    podcast_episode_id: podcastEpisodeId,
  }).select("id").single();

  if (error || !createdArticle) {
    console.error("[admin/je-confesse] publish failed", error);
    redirect("/admin/je-confesse?error=publish");
  }

  await syncArticlePodcastLink(supabase, createdArticle.id, podcastEpisodeId, "jc");

  revalidatePath("/admin/je-confesse");
  revalidatePath("/publications/je-confesse-et-declare");
  revalidatePath("/");
  revalidatePath("/publications");
  redirect("/admin/je-confesse?saved=published");
}

export async function updateConfessionEntry(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id"));
  const title = String(formData.get("title") ?? "").trim();
  const verse_reference = String(formData.get("verse_reference") ?? "").trim();
  const verse_text = String(formData.get("verse_text") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!id || !title || !verse_reference || !verse_text || !body) {
    redirect(`/admin/je-confesse/${id}?error=missing-fields`);
  }

  const article_date = String(formData.get("article_date") ?? "") || undefined;
  const podcastEpisodeId = await getArticlePodcastId(supabase, formData.get("podcast_episode_id"), "jc");

  const { error } = await supabase
    .from("articles")
    .update({
      article_date,
      title,
      verse_reference,
      verse_text,
      body,
      cover_url: String(formData.get("cover_url") ?? "").trim() || null,
      cover_alt: String(formData.get("cover_alt") ?? "").trim() || null,
      seo_keywords: parseTags(String(formData.get("seo_keywords") ?? "")),
      status: String(formData.get("status") ?? "published"),
      reading_time_minutes: computeReadingTime(body),
      podcast_episode_id: podcastEpisodeId,
    })
    .eq("id", id);

  if (error) {
    console.error("[admin/je-confesse] update failed", error);
    redirect(`/admin/je-confesse/${id}?error=save`);
  }

  await syncArticlePodcastLink(supabase, id, podcastEpisodeId, "jc");

  revalidatePath("/admin/je-confesse");
  revalidatePath("/publications/je-confesse-et-declare");
  revalidatePath("/");
  revalidatePath("/publications");
  redirect(`/admin/je-confesse/${id}?saved=1`);
}

