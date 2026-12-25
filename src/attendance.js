export function projection(a, total, target, missed, attend) {
  const goal = target / 100,
    n = total + missed + attend,
    p = a + attend;
  return {
    current: total ? (a * 100) / total : 0,
    next: n ? (p * 100) / n : 0,
    miss: Math.max(0, Math.floor(p / goal - n + 1e-8)),
    recover:
      goal === 1 && p < n
        ? Infinity
        : goal === 1
          ? 0
          : Math.max(0, Math.ceil((goal * n - p) / (1 - goal) - 1e-8)),
  };
}
