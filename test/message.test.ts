import { simulate, bits } from "../src/quantum";
import { decode } from "../src/message";
import test from "node:test";
import assert from "node:assert/strict";
const demo = {
  seed: "LIGHT-102",
  count: 64,
  coverage: 100,
  threshold: 11,
  sample: 20,
  eve: false,
};
const a = simulate(demo),
  b = simulate({ ...demo, eve: true });
test("clean keys and ASCII roundtrip", () => {
  assert.equal(bits(a.remaining), bits(a.remaining, true));
  for (let i = 32; i <= 126; i++)
    assert.equal(decode(a, String.fromCharCode(i))![0].value, i);
});
test("guided example isolates a changed letter and excludes public bits", () => {
  assert.equal(b.errors, 2);
  assert.equal(b.sample.length, 6);
  assert.deepEqual(
    a.remaining.map((r) => r.id),
    b.remaining.map((r) => r.id),
  );
  assert.deepEqual(
    b.remaining.map((r, i) => (r.error ? i + 1 : 0)).filter(Boolean),
    [22],
  );
  assert.equal(
    decode(b, "CAT")!
      .map((d) => d.received)
      .join(""),
    "CAP",
  );
  assert.equal(
    decode(b, "HI")!
      .map((d) => d.received)
      .join(""),
    "HI",
  );
});
test("no repeated pad or silent truncation", () => {
  assert.equal(decode(a, "LONG"), null);
  assert.equal(decode(a, "🌍"), null);
  assert.equal(decode(simulate({ ...demo, sample: 100 }), "X"), null);
});
