const toCents = (value) => Math.round((Number(value) || 0) * 100);
const fromCents = (cents) => ((cents || 0) / 100).toFixed(2);

/**
 * Distributes `totalCents` across items proportionally to `weights` (in cents)
 * using largest-remainder rounding so the resulting integer array sums strictly to `totalCents`.
 */
const distributeProportionalCents = (totalCents, weights) => {
  const count = weights.length;
  if (count === 0) return [];
  const weightSum = weights.reduce((sum, w) => sum + w, 0);

  if (weightSum <= 0) {
    const base = Math.floor(totalCents / count);
    const rem = totalCents - base * count;
    return weights.map((_, idx) => base + (idx < rem ? 1 : 0));
  }

  const shares = weights.map((w, idx) => {
    const exact = (totalCents * w) / weightSum;
    const floorVal = Math.floor(exact);
    return {
      idx,
      floorVal,
      fraction: exact - floorVal,
      weight: w,
    };
  });

  const allocated = shares.reduce((sum, s) => sum + s.floorVal, 0);
  const diff = totalCents - allocated;

  const sorted = [...shares].sort(
    (a, b) => b.fraction - a.fraction || b.weight - a.weight || a.idx - b.idx
  );

  const result = shares.map((s) => s.floorVal);
  for (let i = 0; i < diff && i < sorted.length; i++) {
    result[sorted[i].idx] += 1;
  }
  return result;
};

/**
 * Computes cent-exact `customSplits` from itemized receipt assignments,
 * allocating tax, tip, and rounding remainders proportionally.
 */
export const computeItemizedCustomSplits = ({
  items = [],
  assignments = {},
  total = 0,
  participants = [],
}) => {
  const participantIds = participants.map((p) => p._id?.toString() || p.id?.toString()).filter(Boolean);
  const totalCents = toCents(total);

  if (participantIds.length === 0 || totalCents <= 0) {
    return {
      customSplits: {},
      unassignedCount: items.length,
      itemsSubtotal: 0,
      extraCharges: 0,
    };
  }

  const validSet = new Set(participantIds);
  const baseCentsByParticipant = Object.fromEntries(participantIds.map((id) => [id, 0]));
  let unassignedCount = 0;
  let itemsSubtotalCents = 0;

  items.forEach((item, idx) => {
    const priceCents = toCents(item?.price);
    if (priceCents <= 0) return;

    itemsSubtotalCents += priceCents;
    const rawAssigned = Array.isArray(assignments[idx]) ? assignments[idx] : [];
    const assigned = rawAssigned.map((id) => id.toString()).filter((id) => validSet.has(id));

    const recipients = assigned.length > 0 ? assigned : participantIds;
    if (assigned.length === 0) {
      unassignedCount += 1;
    }

    const base = Math.floor(priceCents / recipients.length);
    const rem = priceCents - base * recipients.length;
    recipients.forEach((id, rIdx) => {
      baseCentsByParticipant[id] += base + (rIdx < rem ? 1 : 0);
    });
  });

  const weights = participantIds.map((id) => baseCentsByParticipant[id]);
  const finalCents = distributeProportionalCents(totalCents, weights);

  const customSplits = {};
  participantIds.forEach((id, idx) => {
    customSplits[id] = fromCents(finalCents[idx]);
  });

  return {
    customSplits,
    unassignedCount,
    itemsSubtotal: Number((itemsSubtotalCents / 100).toFixed(2)),
    extraCharges: Number(((totalCents - itemsSubtotalCents) / 100).toFixed(2)),
  };
};
