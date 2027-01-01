export function calculateTransfers(results) {
  const netByPlayer = {};
  results.forEach((result) => {
    netByPlayer[result.player_id] = result.net_profit || 0;
  });
  const creditors = Object.entries(netByPlayer)
    .filter(([, d]) => d > 0)
    .map(([d, h]) => ({
      id: d,
      amount: h,
    }))
    .sort((d, h) => h.amount - d.amount);
  const debtors = Object.entries(netByPlayer)
    .filter(([, d]) => d < 0)
    .map(([d, h]) => ({
      id: d,
      amount: -h,
    }))
    .sort((d, h) => h.amount - d.amount);
  const transfers = [];
  let creditorIndex = 0;
  let debtorIndex = 0;
  const creditorsLeft = creditors.map((d) => ({
    ...d,
  }));
  const debtorsLeft = debtors.map((d) => ({
    ...d,
  }));
  for (; creditorIndex < creditorsLeft.length && debtorIndex < debtorsLeft.length;) {
    const d = Math.min(creditorsLeft[creditorIndex].amount, debtorsLeft[debtorIndex].amount);
    d > 0.01 &&
      transfers.push({
        from: debtorsLeft[debtorIndex].id,
        to: creditorsLeft[creditorIndex].id,
        amount: Math.round(d),
      });
    creditorsLeft[creditorIndex].amount -= d;
    debtorsLeft[debtorIndex].amount -= d;
    creditorsLeft[creditorIndex].amount < 0.01 && creditorIndex++;
    debtorsLeft[debtorIndex].amount < 0.01 && debtorIndex++;
  }
  return transfers;
}
