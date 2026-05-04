class KnapsackSolver {
  static solve(items, capacity) {
    const sortedItems = [...items].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const n = sortedItems.length;

    const dp = Array(n + 1)
      .fill(null)
      .map(() => Array(capacity + 1).fill(0));

    for (let i = 1; i <= n; i++) {
      const item = sortedItems[i - 1];
      const weight = item.weight;
      const value = item.value;

      for (let w = 0; w <= capacity; w++) {
        dp[i][w] = dp[i - 1][w];

        if (weight <= w) {
          dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - weight] + value);
        }
      }
    }

    const selectedIds = [];
    let w = capacity;

    for (let i = n; i > 0 && w > 0; i--) {
      if (dp[i][w] !== dp[i - 1][w]) {
        const item = sortedItems[i - 1];
        selectedIds.push(item.id);
        w -= item.weight;
      }
    }

    selectedIds.sort((a, b) => String(a).localeCompare(String(b)));

    return {
      selectedIds,
      totalWeight: capacity - w,
      totalValue: dp[n][capacity],
    };
  }
}

module.exports = KnapsackSolver;
