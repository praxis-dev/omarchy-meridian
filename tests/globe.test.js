const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const test = require("node:test")

// GlobeModel.js opens with QML's `.pragma library`, which node cannot parse.
const source = fs.readFileSync(path.join(__dirname, "..", "GlobeModel.js"), "utf8")
  .replace(/^\.pragma library/, "")
const mod = { exports: {} }
new Function("module", source)(mod)
const Solar = mod.exports

function inside(poly, x, y) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

// Every view below is checked point by point against the sun's real elevation.
function check(sub, depression, spin, viewLat) {
  const r = 100
  const poly = Solar.nightOutline(sub, depression, spin, viewLat, r, 96)
  let tested = 0
  for (let lat = -85; lat <= 85; lat += 5) {
    for (let lon = -180; lon < 180; lon += 5) {
      const p = Solar.project(lat, lon, spin, viewLat, r)
      if (!p.visible || p.cosc < 0.05) continue
      const elevation = Solar.solarElevation(lat, lon, sub)
      if (Math.abs(elevation + depression) < 1.5) continue      // on the line itself
      assert.strictEqual(inside(poly, p.x, p.y), elevation < -depression,
        `lat ${lat} lon ${lon} sun ${sub.lat},${sub.lon} depth ${depression} view ${viewLat},${spin}`)
      tested++
    }
  }
  assert.ok(tested > 100)
}

test("night outline covers exactly the places where the sun is down", () => {
  const suns = [{ lat: 0, lon: 0 }, { lat: 23.4, lon: 120 }, { lat: -21.6, lon: -75 }]
  const views = [[0, 0], [45, 20], [170, -30], [-120, 60], [90, 89], [-60, -89]]
  for (const sub of suns)
    for (const [spin, viewLat] of views)
      for (const depression of [0, 6, 12, 18]) check(sub, depression, spin, viewLat)
})

test("night outline with the sun straight ahead or straight behind", () => {
  const sub = { lat: 10, lon: 40 }
  assert.deepStrictEqual(Solar.nightOutline(sub, 0, 40, 10, 100, 48), [])
  check(sub, 0, -140, -10)
  check(sub, 18, -140, -10)
  check(sub, 18, 40, 10)
})
