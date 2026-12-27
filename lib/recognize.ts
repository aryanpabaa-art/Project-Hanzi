import { Graphics } from './dictionary'
type Point = number[]
// Compare ordered paths after centering and uniform scaling. Preserve direction and aspect.
function sample(lines: Point[][]) {
  const pts = lines.flat(),
    xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.min(...ys),
    w = Math.max(...xs) - x,
    h = Math.max(...ys) - y,
    k = Math.max(w, h, 1)
  return lines.flatMap((l) => {
    let d = [0]
    for (let i = 1; i < l.length; i++)
      d.push(d[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]))
    return Array.from({ length: 6 }, (_, j) => {
      const target = d[d.length - 1] * (j / 5),
        i = d.findIndex((v) => v >= target),
        a = l[Math.max(0, i - 1)],
        b = l[i],
        r = i ? (target - d[i - 1]) / (d[i] - d[i - 1] || 1) : 0
      return [(a[0] + r * (b[0] - a[0]) - x - w / 2) / k, (a[1] + r * (b[1] - a[1]) - y - h / 2) / k]
    })
  })
}
export function match(lines: Point[][], ink: Graphics) {
  if (!lines.length) return []
  const sketch = sample(lines),
    choices: { char: string; score: number }[] = []
  for (const [char, g] of Object.entries(ink)) {
    if (g.medians.length !== lines.length || g.medians.some((l) => !l.length)) continue
    const candidate = sample(g.medians.map((l) => l.map(([x, y]) => [x, 900 - y])))
    choices.push({
      char,
      score: sketch.reduce(
        (sum, p, i) => sum + Math.hypot(p[0] - candidate[i][0], p[1] - candidate[i][1]),
        0
      ),
    })
  }
  return choices
    .sort((a, b) => a.score - b.score)
    .slice(0, 9)
    .map((v) => v.char)
}
