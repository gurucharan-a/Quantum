import test from "node:test";
import assert from "node:assert/strict";
import { prepare, measure, simulate, allStates, csv } from "../src/quantum";
const cfg = {
  seed: "paired",
  count: 10000,
  eve: true,
  coverage: 100,
  sample: 60,
  threshold: 11,
};
const ideal = simulate({ ...cfg, eve: false }),
  attack = simulate(cfg);
test("all four encodings", () =>
  assert.deepEqual(
    allStates.map((x) => [x.ket, x.angle]),
    [
      ["H", 0],
      ["V", 90],
      ["D", 45],
      ["A", -45],
    ],
  ));
test("zero noise", () => {
  assert.equal(ideal.observed, 0);
  assert.ok(
    ideal.sifted.every((r) => !r.error && !r.eve && r.bob.output === r.alice),
  );
});
test("mismatch discarded", () =>
  assert.ok(
    attack.rows
      .filter((r) => r.alice.basis !== r.bob.output.basis)
      .every((r) => !r.matched && !r.error && !r.sampled),
  ));
test("every match retained", () =>
  assert.deepEqual(
    attack.sifted,
    attack.rows.filter((r) => r.alice.basis === r.bob.output.basis),
  ));
test("correct Eve basis preserves state", () =>
  assert.ok(
    attack.sifted
      .filter((r) => !r.eve!.random)
      .every((r) => r.eve!.resent === r.alice && !r.error),
  ));
test("conjugate measurement equally likely, project and resend", () => {
  for (const s of allStates)
    for (const coin of [0, 0.49999, 0.5, 0.9999])
      assert.deepEqual(
        measure(s, s.basis === "+" ? "×" : "+", coin).output,
        prepare(s.basis === "+" ? "×" : "+", coin < 0.5 ? 0 : 1),
      );
  const wrong = attack.sifted.filter((r) => r.eve!.random);
  assert.ok(
    Math.abs(
      wrong.filter((r) => r.eve!.output.bit).length / wrong.length - 0.5,
    ) < 0.04,
  );
  assert.ok(wrong.every((r) => r.bob.input === r.eve!.output && r.bob.random));
});
for (const coverage of [0, 25, 50, 100])
  test(
    "coverage " + coverage + "% follows f/4 over large random samples",
    () => {
      const r = simulate({ ...cfg, count: 80000, coverage });
      assert.equal(r.expected, coverage / 4);
      assert.ok(Math.abs(r.observed! - coverage / 4) < 1);
    },
  );
test("public sample excluded, same public positions in paired runs", () => {
  assert.equal(attack.sample.length, Math.round(attack.sifted.length * 0.6));
  assert.ok(attack.remaining.every((r) => !r.sampled));
  assert.equal(
    attack.remaining.length + attack.sample.length,
    attack.sifted.length,
  );
  assert.deepEqual(
    attack.sample.map((r) => r.id),
    ideal.sample.map((r) => r.id),
  );
  assert.equal(attack.observed, (100 * attack.errors) / attack.sample.length);
});
test("reproducible", () => assert.deepEqual(simulate(cfg), attack));
test("empty sample or key", () => {
  for (const changes of [{ count: 0 }, { sample: 0 }]) {
    const r = simulate({ ...cfg, ...changes });
    assert.equal(r.observed, null);
    assert.equal(r.decision, "insufficient");
  }
  assert.equal(simulate({ ...cfg, sample: 100 }).remaining.length, 0);
});
test("CSV includes every record", () =>
  assert.equal(csv(attack).split("\n").length, 10001));
