import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

const expectedParagraphs = [
  "Je crois en Dieu le Père, en Jésus-Christ son Fils, et au Saint-Esprit. Je crois que Jésus-Christ, par sa mort et sa résurrection, a accompli l'œuvre de notre rédemption et rendu possible une vie nouvelle pour tous ceux qui croient en lui.",
  "Je crois que celui qui reçoit Jésus-Christ reçoit la vie de Dieu et devient une nouvelle création, né de Dieu, appelé à vivre dans la conscience de sa nouvelle identité et dans la communion avec son Père céleste.",
  "Je crois que la Parole de Dieu est la vérité, qu'elle révèle la volonté du Père, notre identité en Christ et les réalités spirituelles qui nous appartiennent en lui. Elle constitue le fondement de ma foi, de mon enseignement et de ma manière de vivre.",
  "Je crois que la foi est la réponse de l'homme à la Parole de Dieu. Elle reçoit ce que Dieu a donné, s'exprime par la confession de sa Parole et se manifeste par des actes conformes à ce que nous croyons.",
  "Je crois que le Saint-Esprit habite en celui qui est né de Dieu, qu'il le conduit dans la vérité, lui révèle les profondeurs de Dieu et le rend capable de manifester la vie et la puissance de Christ.",
  "Je crois que le chrétien est appelé à connaître Dieu intimement comme son Père (Jean 17:3), afin de marcher dans son héritage en Christ et de manifester sa nature divine sur la terre.",
  "Je crois que l'Évangile de Jésus-Christ est la puissance de Dieu pour le salut de quiconque croit (Romains 1:16). Ce salut est l'œuvre de Dieu qui délivre, restaure et préserve l'homme.",
  "Ma conviction est que la vie reçue en Jésus-Christ doit être connue, vécue et manifestée.",
];

test("la page conserve les huit paragraphes validés, sans omission", async () => {
  const page = await read("src/app/(site)/profession-de-foi/page.tsx");
  for (const paragraph of expectedParagraphs) assert.ok(page.includes(paragraph), paragraph);
  assert.equal((page.match(/^  "(?:Je crois|Ma conviction)/gm) ?? []).length, 8);
  assert.ok(page.includes('alternates: { canonical: "/profession-de-foi" }'));
});

test("les accès à la profession de foi restent présents", async () => {
  const [footer, links, sitemap, migration] = await Promise.all([
    read("src/lib/content/footer.ts"),
    read("src/lib/content/linkableResources.ts"),
    read("src/app/sitemap.ts"),
    read("../supabase/migrations/20261204000000_profession_de_foi_navigation.sql"),
  ]);
  for (const source of [footer, links, sitemap, migration]) {
    assert.ok(source.includes("/profession-de-foi"));
  }
  assert.ok(migration.includes("'La mission'"));
  assert.ok(migration.includes("mission_position + 1"));
});

test("la bibliothèque visuelle validée reste accessible dans l’Admin", async () => {
  const admin = await read("src/app/admin/(protected)/page.tsx");
  assert.ok(admin.includes("SHM_VISUAL_IDENTITY_FOR_AI"));
  assert.ok(admin.includes("SHM-IDENTITE-VISUELLE-POUR-IA.md"));
  assert.ok(admin.includes("Télécharger la bibliothèque IA"));
});
