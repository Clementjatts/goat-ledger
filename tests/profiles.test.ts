import assert from "node:assert/strict";
import test from "node:test";
import { PROFILES } from "../lib/profiles.ts";

test("every profile fact cites a listed source, at least one outside this ledger", () => {
  for (const [player, profile] of Object.entries(PROFILES)) {
    const ids = new Set(profile.sources.map((source) => source.id));
    const cited = [
      profile.fullNameSources, profile.bornSources, profile.birthplaceSources, profile.nation.sources,
      ...(profile.fullNameNote ? [profile.fullNameNote.sources] : []),
      ...profile.facts.map((fact) => fact.sources),
      ...profile.clubs.map((spell) => spell.sources),
      ...profile.debuts.map((debut) => debut.sources),
    ];
    for (const list of cited) {
      assert.ok(list.length > 0, `${player}: a fact has no source`);
      for (const id of list) assert.ok(ids.has(id), `${player}: unknown source ${id}`);
      assert.ok(list.some((id) => id !== "ledger"), `${player}: a fact cites only the ledger`);
    }
  }
});

test("profile copy has no em dashes", () => {
  assert.ok(!JSON.stringify(PROFILES).includes("\u2014"));
});
