// FSRS-6, standard 21 weights. See ATTRIBUTION.md for algorithm reference.
export const DAY = 86400000
export type Memory = {
  due: number
  last: number
  stability: number
  difficulty: number
  reps: number
  lapses: number
  grade: number
}
const w = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614,
  0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
]
const factor = Math.pow(0.9, -1 / w[20]) - 1
export const recall = (days: number, S: number) => Math.pow(1 + (factor * days) / S, -w[20])
const initial = (g: number) => w[4] - Math.exp(w[5] * (g - 1)) + 1
export function rate(m: Memory | undefined, g: number, now = Date.now(), target = 0.9): Memory {
  if (![1, 2, 3, 4].includes(g) || target < 0.7 || target > 0.99) throw Error('Invalid scheduling input')
  let d = initial(g),
    s = w[g - 1]
  if (m) {
    const S = m.stability,
      D = m.difficulty,
      t = Math.max(0, Math.floor((now - m.last) / DAY)),
      r = recall(t, S)
    d = w[7] * initial(4) + (1 - w[7]) * (D - (w[6] * (g - 3) * (10 - D)) / 9)
    const short = Math.exp(w[17] * (g - 3 + w[18])) * S ** -w[19]
    if (!t) s = S * Math.max(g >= 2 ? 1 : 0, short)
    else if (g === 1)
      s = Math.min(
        S / Math.exp(w[17] * w[18]),
        w[11] * D ** -w[12] * ((S + 1) ** w[13] - 1) * Math.exp(w[14] * (1 - r))
      )
    else
      s =
        S *
        (1 +
          Math.exp(w[8]) *
            (11 - D) *
            S ** -w[9] *
            (Math.exp(w[10] * (1 - r)) - 1) *
            (g === 2 ? w[15] : g === 4 ? w[16] : 1))
  }
  s = Math.min(36500, Math.max(0.001, s))
  const days = Math.max(1, Math.min(36500, Math.round((s / factor) * (target ** (-1 / w[20]) - 1))))
  const interval = g === 1 ? 60000 : g === 2 && (!m || m.grade === 1) ? 360000 : days * DAY
  return {
    due: now + interval,
    last: now,
    stability: s,
    difficulty: Math.min(10, Math.max(1, d)),
    reps: (m?.reps || 0) + 1,
    lapses: (m?.lapses || 0) + Number(!!m && g === 1),
    grade: g,
  }
}
export const interval = (n: number) =>
  n < DAY ? Math.round(n / 60000) + 'm' : Math.round(n / DAY) + 'd'
