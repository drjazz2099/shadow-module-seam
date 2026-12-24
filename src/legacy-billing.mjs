// Intentionally messy legacy billing module — affectionately inspired by
// real-world payment cores that accumulated years of exceptions and if-blocks.
// Note the cryptic field names (amt_ct, cc_cd, flg_vip, leg_grp) that should
// never leak across the anti-corruption layer into new services.

export function calculateLegacyCharge(rawPayload) {
  const amt = rawPayload.amt_ct;
  const currency = rawPayload.cc_cd || "CHF";
  const tier = rawPayload.flg_vip === 1 ? "VIP" : "STD";
  const group = rawPayload.leg_grp || "";

  let fee = 0;
  let note = "standard";

  // Ancient 2016 one-off client exception
  if (group === "PARTNER_1999") {
    fee = 0;
    note = "legacy-waiver-1999";
  } else if (group === "CATALOGUE_BULK" && amt > 50000) {
    // Legacy bundled discount formula kept verbatim
    fee = Math.floor(amt * 0.012);
    note = "legacy-bulk-override";
  } else {
    // Standard 80% path
    fee = tier === "VIP" ? Math.round(amt * 0.015) : Math.round(amt * 0.025);
    if (currency === "CHF") {
      // Swiss 5-Rappen rounding
      fee = Math.round(fee / 5) * 5;
    }
  }

  return {
    tot_ct: amt + fee,
    fee_ct: fee,
    cc_cd: currency,
    src_note: note
  };
}
