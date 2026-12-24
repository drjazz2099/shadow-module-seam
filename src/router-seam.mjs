import { calculateLegacyCharge } from "./legacy-billing.mjs";
import { calculateStandardCharge } from "./shadow-billing.mjs";

const LEGACY_ONLY_GROUPS = new Set(["PARTNER_1999", "CATALOGUE_BULK"]);

// Anti-corruption layer: translate cryptic legacy payloads into clean domain objects.
export function translateFromLegacy(rawPayload) {
  return {
    id: rawPayload.tx_id,
    amountCents: rawPayload.amt_ct,
    currency: rawPayload.cc_cd || "CHF",
    isVip: rawPayload.flg_vip === 1,
    legacyGroup: rawPayload.leg_grp || null
  };
}

// Temporary suture seam: peels off the boring 80% into the clean shadow subsystem,
// bounces known legacy exceptions back to the quarantined core, and reconciles
// drift using the legacy core as the single source of truth.
export class BillingSeamRouter {
  constructor({ useShadowForStandard = false, minParitySamples = 50 } = {}) {
    this.useShadowForStandard = useShadowForStandard;
    this.minParitySamples = minParitySamples;
    this.shadowStore = new Map();
    this.samplesChecked = 0;
    this.drifts = [];
  }

  process(rawPayload) {
    const clean = translateFromLegacy(rawPayload);

    // Bounce ancient exceptions straight back to the quarantined legacy core.
    if (clean.legacyGroup && LEGACY_ONLY_GROUPS.has(clean.legacyGroup)) {
      const res = calculateLegacyCharge(rawPayload);
      return {
        id: clean.id,
        totalCents: res.tot_ct,
        feeCents: res.fee_ct,
        currency: res.cc_cd,
        routedTo: "legacy-quarantine"
      };
    }

    // Legacy remains the single source of truth while verifying parity.
    const legacyOut = calculateLegacyCharge(rawPayload);
    const shadowOut = calculateStandardCharge(clean);

    // One-way sync to shadow store (never dual-write back to legacy).
    this.shadowStore.set(clean.id, {
      totalCents: legacyOut.tot_ct,
      feeCents: legacyOut.fee_ct,
      currency: legacyOut.cc_cd
    });

    this.samplesChecked += 1;
    if (legacyOut.tot_ct !== shadowOut.totalCents || legacyOut.fee_ct !== shadowOut.feeCents) {
      this.drifts.push({
        id: clean.id,
        legacy: { totalCents: legacyOut.tot_ct, feeCents: legacyOut.fee_ct },
        shadow: { totalCents: shadowOut.totalCents, feeCents: shadowOut.feeCents }
      });
    }

    const picked = this.useShadowForStandard && this.drifts.length === 0 ? shadowOut : {
      totalCents: legacyOut.tot_ct,
      feeCents: legacyOut.fee_ct,
      currency: legacyOut.cc_cd
    };

    return {
      id: clean.id,
      totalCents: picked.totalCents,
      feeCents: picked.feeCents,
      currency: picked.currency,
      routedTo: this.useShadowForStandard && this.drifts.length === 0 ? "shadow" : "legacy-truth"
    };
  }

  // Hard retirement trigger: only cut the temporary suture out once parity holds.
  canRetireLegacyForStandard() {
    return this.samplesChecked >= this.minParitySamples && this.drifts.length === 0;
  }
}
