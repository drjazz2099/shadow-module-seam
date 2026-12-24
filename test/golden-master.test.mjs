import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { calculateLegacyCharge } from "../src/legacy-billing.mjs";
import { BillingSeamRouter, translateFromLegacy } from "../src/router-seam.mjs";

const golden = JSON.parse(
  fs.readFileSync(new URL("./fixtures/golden-master.json", import.meta.url), "utf8")
);

test("legacy module still matches golden-master snapshot", () => {
  for (const row of golden) {
    assert.deepEqual(calculateLegacyCharge(row.input), row.expected, `mismatch on ${row.input.tx_id}`);
  }
});

test("anti-corruption layer translates cryptic fields cleanly", () => {
  const clean = translateFromLegacy({ tx_id: "x1", amt_ct: 500, cc_cd: "CHF", flg_vip: 1 });
  assert.deepEqual(clean, {
    id: "x1",
    amountCents: 500,
    currency: "CHF",
    isVip: true,
    legacyGroup: null
  });
});

test("router peels off boring 80%, bounces legacy exceptions, and gates retirement", () => {
  const router = new BillingSeamRouter({ useShadowForStandard: true, minParitySamples: 4 });
  assert.equal(router.canRetireLegacyForStandard(), false);

  for (const row of golden) {
    const out = router.process(row.input);
    assert.equal(out.totalCents, row.expected.tot_ct);
    assert.equal(out.feeCents, row.expected.fee_ct);
    if (row.input.leg_grp) {
      assert.equal(out.routedTo, "legacy-quarantine");
    } else {
      assert.equal(out.routedTo, "shadow");
    }
  }

  assert.equal(router.drifts.length, 0);
  assert.equal(router.shadowStore.size, 4);
  assert.equal(router.canRetireLegacyForStandard(), true);
});
