import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("la balise de vérification du domaine Facebook reste dans le head global", async () => {
  const layout = await readFile(
    new URL("../src/app/layout.tsx", import.meta.url),
    "utf8",
  );

  assert.match(
    layout,
    /<head>[\s\S]*name="facebook-domain-verification"[\s\S]*content="38qzdpse1ekciwdibxy4e8kqun6hy2"[\s\S]*<\/head>/,
  );
});
