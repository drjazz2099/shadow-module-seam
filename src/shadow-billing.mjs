// Clean, agent-ready shadow subsystem handling the boring 80% standard cases.
// Speaks clean domain terms (amountCents, currency, isVip) instead of legacy flags.

export function calculateStandardCharge({ amountCents, currency, isVip }) {
  const rate = isVip ? 0.015 : 0.025;
  let feeCents = Math.round(amountCents * rate);

  if (currency === "CHF") {
    feeCents = Math.round(feeCents / 5) * 5;
  }

  return {
    totalCents: amountCents + feeCents,
    feeCents,
    currency,
    source: "shadow"
  };
}
