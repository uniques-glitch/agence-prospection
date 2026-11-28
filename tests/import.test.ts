import { test } from "node:test";
import assert from "node:assert/strict";
import { csvToObjects, parseCsv } from "../src/lib/csv.ts";
import { brandFromCsvRow } from "../src/lib/import.ts";

test("lit un CSV avec BOM, guillemets et points-virgules", () => {
  const rows = parseCsv('﻿a;b\r\n"x;y";"il dit ""oui"""\n');
  assert.deepEqual(rows, [["a", "b"], ["x;y", 'il dit "oui"']]);
});

test("transforme une ligne en marque", () => {
  const [row] = csvToObjects(
    "Marque;Segment;Société;SIREN;Ville;Site;Email de contact;Type d'adresse;Opposition SIRENE;Remarque\n" +
      "Rouje;B (estimé);ROUJE;817934797;Paris;rouje.com;hello@rouje.com;générique;Non;\n",
  );
  const b = brandFromCsvRow(row!);
  assert.equal(b?.segment, "B");
  assert.equal(b?.email, "hello@rouje.com");
  assert.equal(b?.emailSource, "le site rouje.com");
  assert.equal(b?.sireneOpposition, "Non");
});

test("ignore une adresse email invalide", () => {
  const b = brandFromCsvRow({ Marque: "X", Email: "pas une adresse" });
  assert.equal(b?.email, null);
});
