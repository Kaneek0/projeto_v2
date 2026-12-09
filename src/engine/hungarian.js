/**
 * Algoritmo Húngaro (Munkres / Jonker-Volgenant O(N^3)) sem dependências externas
 * para pareamento bipartido ótimo de custo mínimo / lucro máximo.
 *
 * Recebe matriz retangular `weights[row][col]` onde `weights[r][c]` representa
 * o ganho (lucro) de atribuir a linha `r` à coluna `c`.
 * Linhas ou colunas em excesso recebem atribuição nula ou lucro 0.
 * Se `forbidNegative` for true, pares com `weights[r][c] <= 0` são ignorados no resultado final.
 */
export function solveMaxWeightAssignment(weights, { forbidNonPositive = true } = {}) {
  const numRows = Array.isArray(weights) ? weights.length : 0;
  const numCols = numRows > 0 && Array.isArray(weights[0]) ? weights[0].length : 0;
  if (numRows === 0 || numCols === 0) {
    return { assignments: [], totalWeight: 0 };
  }

  const n = Math.max(numRows, numCols);
  let maxVal = 0;
  for (let r = 0; r < numRows; r += 1) {
    for (let c = 0; c < numCols; c += 1) {
      const w = Number(weights[r][c]) || 0;
      if (w > maxVal) maxVal = w;
    }
  }

  // Converte problema de maximização de lucros em minimização de custos não-negativos
  const cost = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => {
      if (r < numRows && c < numCols) {
        const w = Number(weights[r][c]) || 0;
        return maxVal - w;
      }
      return maxVal;
    })
  );

  // Algoritmo Húngaro clássico em O(n^3) (1-indexado internamente conforme Jonker-Volgenant)
  const u = new Float64Array(n + 1);
  const v = new Float64Array(n + 1);
  const p = new Int32Array(n + 1);
  const way = new Int32Array(n + 1);

  for (let i = 1; i <= n; i += 1) {
    p[0] = i;
    let j0 = 0;
    const minv = new Float64Array(n + 1).fill(Infinity);
    const used = new Uint8Array(n + 1);

    do {
      used[j0] = 1;
      const i0 = p[j0];
      let delta = Infinity;
      let j1 = 0;

      for (let j = 1; j <= n; j += 1) {
        if (used[j]) continue;
        const cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
        if (cur < minv[j]) {
          minv[j] = cur;
          way[j] = j0;
        }
        if (minv[j] < delta) {
          delta = minv[j];
          j1 = j;
        }
      }

      for (let j = 0; j <= n; j += 1) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else {
          minv[j] -= delta;
        }
      }

      j0 = j1;
    } while (p[j0] !== 0);

    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0 !== 0);
  }

  const assignments = [];
  let totalWeight = 0;
  for (let j = 1; j <= n; j += 1) {
    const r = p[j] - 1;
    const c = j - 1;
    if (r >= 0 && r < numRows && c >= 0 && c < numCols) {
      const w = Number(weights[r][c]) || 0;
      if (forbidNonPositive && w <= 0) continue;
      assignments.push({ row: r, col: c, weight: w });
      totalWeight += w;
    }
  }

  assignments.sort((a, b) => a.col - b.col);
  return { assignments, totalWeight };
}
