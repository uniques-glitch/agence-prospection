import { test } from "node:test";
import assert from "node:assert/strict";
import { fillPlaceholders, missingPlaceholders, templatesForSegment, SEGMENT_TEMPLATES } from "../src/lib/templates.ts";

test("remplit les éléments connus et laisse les autres", () => {
  const out = fillPlaceholders("Bonjour {Prénom}, {Marque} sur {App}", { Prénom: "Léa", Marque: "Rouje", App: "" });
  assert.equal(out, "Bonjour Léa, Rouje sur {App}");
  assert.deepEqual(missingPlaceholders(out), ["{App}"]);
});

test("un email entièrement rempli n'a plus rien à compléter", () => {
  const tpl = SEGMENT_TEMPLATES.A.email1;
  const values = { Prénom: "Léa", Marque: "Rouje", App: "Glimora", détail: "votre robe Gabin" };
  const text = fillPlaceholders(tpl.subject + "\n" + tpl.body, values);
  assert.deepEqual(missingPlaceholders(text), []);
});

test("segment C : un seul message", () => {
  assert.deepEqual(Object.keys(templatesForSegment("C")), ["email1"]);
  assert.deepEqual(Object.keys(templatesForSegment("B")), ["email1", "relance1", "relance2"]);
});

test("les emails parlent de lettre d'intention et pas de prix", () => {
  for (const seg of ["A", "B"] as const) {
    const body = SEGMENT_TEMPLATES[seg].email1.body;
    assert.match(body, /lettres? d'intention/);
    assert.doesNotMatch(body, /€|prix/i);
  }
});
