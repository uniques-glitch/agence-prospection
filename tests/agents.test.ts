import { test } from "node:test";
import assert from "node:assert/strict";
import { extractEmails, extractSiren, htmlToText, normalizeWebsite } from "../src/lib/agents/web.ts";
import { addUsage, emptyUsage } from "../src/lib/agents/usage.ts";
import { acceptRevision } from "../src/lib/agents/redaction.ts";
import { domainOf, normalizeName } from "../src/lib/agents/context.ts";
import { fillPlaceholders, missingPlaceholders, templatesForSegment, withoutMissingFirstName } from "../src/lib/templates.ts";

test("les adresses viennent de la page, liens mailto compris", () => {
  const html = `<p>Écrivez-nous : <a href="mailto:presse@marque.fr">ici</a></p><p>contact&#64;marque.fr</p><img src="logo@2x.png">`;
  const text = htmlToText(html);
  assert.deepEqual(extractEmails(text).sort(), ["contact@marque.fr", "presse@marque.fr"]);
});

test("SIREN lu dans les mentions légales", () => {
  assert.equal(extractSiren("RCS Paris 812 345 678 - capital 1000 €"), "812345678");
  assert.equal(extractSiren("Aucun numéro ici 123"), null);
});

test("sites et noms normalisés pour repérer les doublons", () => {
  assert.equal(normalizeWebsite("rouje.com/fr"), "https://rouje.com");
  assert.equal(domainOf("https://www.Rouje.com/fr"), "rouje.com");
  assert.equal(normalizeName("Maison Château-Rouge"), normalizeName("maison chateau rouge"));
});

test("coût d'un appel : jetons et recherches web", () => {
  const u = emptyUsage();
  addUsage(u, { input_tokens: 1_000_000, output_tokens: 100_000, server_tool_use: { web_search_requests: 10 } });
  assert.equal(u.inputTokens, 1_000_000);
  assert.equal(Math.round(u.costUsd * 100) / 100, 4 + 2 + 0.1);
});

test("la relecture ne peut pas retirer un élément entre accolades", () => {
  const before = "Bonjour Léa,\nJ'ai vu votre veste. {App} est une application.";
  assert.equal(acceptRevision(before, before.replace("veste.", "veste en lin.")), true);
  assert.equal(acceptRevision(before, before.replace("{App}", "Notre app")), false);
  assert.equal(acceptRevision(before, "Bonjour {App}"), false);
});

test("sans prénom, l'email commence par « Bonjour, »", () => {
  const body = templatesForSegment("A").email1!.body;
  const out = fillPlaceholders(withoutMissingFirstName(body, null), { Marque: "X", détail: "y", App: "Z" });
  assert.match(out, /^Bonjour,\n/);
  assert.deepEqual(missingPlaceholders(out), []);
});

test("marque étrangère : modèles en anglais, mêmes éléments à remplir", () => {
  for (const seg of ["A", "B", "C"]) {
    const fr = templatesForSegment(seg, "fr");
    const en = templatesForSegment(seg, "en");
    assert.deepEqual(Object.keys(en), Object.keys(fr));
    for (const step of Object.keys(fr) as (keyof typeof fr)[]) {
      const f = missingPlaceholders(fr[step]!.subject + fr[step]!.body).sort();
      const e = missingPlaceholders(en[step]!.subject + en[step]!.body).sort();
      assert.deepEqual(e, f);
      assert.doesNotMatch(en[step]!.body, /Bonjour|lettre d'intention|Merci/);
    }
  }
  assert.match(withoutMissingFirstName(templatesForSegment("B", "en").email1!.body, ""), /^Hello,\n/);
});

test("règle du mot de passe", async () => {
  const { passwordProblem } = await import("../src/lib/password.ts");
  assert.match(passwordProblem("court", "a@b.fr") ?? "", /10 caractères/);
  assert.match(passwordProblem("a@b.fr.long", "A@B.FR.LONG") ?? "", /adresse email/);
  assert.equal(passwordProblem("lapin-bleu-2026", "a@b.fr"), null);
});

test("lettre d'intention : texte du modèle, en français et en anglais", async () => {
  const { letterText, videoEmbed, supportLink } = await import("../src/lib/letters.ts");
  const f = { company: "SAS Rouje", firstName: "Léa", lastName: "Martin", role: "fondatrice", city: "Paris", appName: "NomApp", holders: "ses fondateurs", date: "1 décembre 2026" };
  const fr = letterText("fr", f);
  assert.match(fr, /SAS Rouje, représentée par Léa Martin, fondatrice/);
  assert.match(fr, /ni un engagement d'achat, ni un engagement de paiement, ni un contrat/);
  assert.match(letterText("en", f), /neither a purchase commitment/);
  assert.equal(videoEmbed("https://youtu.be/abcDEF123"), "https://www.youtube-nocookie.com/embed/abcDEF123");
  assert.equal(videoEmbed("https://vimeo.com/12345"), "https://player.vimeo.com/video/12345?dnt=1");
  assert.equal(videoEmbed("https://exemple.fr/video.mp4"), null);
  assert.equal(supportLink("https://site.fr/", "tok"), "https://site.fr/soutien/tok");
  assert.equal(supportLink("", "tok"), null);
});

test("la relance donne le lien de signature", () => {
  const body = templatesForSegment("A").relance1!.body;
  assert.match(body, /\{Lien lettre\}/);
  const filled = fillPlaceholders(body, { Prénom: "Léa", App: "NomApp", Marque: "Rouje", détail: "x", "Lien lettre": "https://site.fr/soutien/abc" });
  assert.deepEqual(missingPlaceholders(filled), []);
});

test("un plafond de dépense Claude arrête l'agent avec un message lisible", async () => {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const { explainApiError, ClaudeUnavailableError } = await import("../src/lib/agents/llm.ts");
  const body = { type: "error", error: { type: "invalid_request_error", message: "You have reached your specified API usage limits. You will regain access on 2026-12-01 at 00:00 UTC." } };
  const err = explainApiError(Anthropic.APIError.generate(400, body, undefined, new Headers()));
  assert.ok(err instanceof ClaudeUnavailableError);
  assert.match(err.message, /Plafond de dépense mensuel/);
  assert.match(err.message, /1 décembre/);
  assert.doesNotMatch(err.message, /request_id|\{/);
  const other = explainApiError(Anthropic.APIError.generate(400, { type: "error", error: { type: "invalid_request_error", message: "bad input" } }, undefined, new Headers()));
  assert.ok(!(other instanceof ClaudeUnavailableError));
});
