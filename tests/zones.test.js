const assert = require("node:assert")
const test = require("node:test")
const Model = require("../Model.js")

const catalog = "America/Los_Angeles\nAmerica/Denver\nEurope/Paris\n"
const labels = list => list.map(o => o.label)

test("a US zone is found by its abbreviation, ahead of everything else", () => {
  const options = Model.zoneOptions(catalog, [])
  assert.strictEqual(Model.searchZones(options, "pst", 6)[0].label, "Pacific Time")
  assert.strictEqual(Model.searchZones(options, "PDT", 6)[0].value, "America/Los_Angeles")
  assert.strictEqual(Model.searchZones(options, "mnt", 6)[0].label, "Mountain Time")
  assert.strictEqual(Model.searchZones(options, "est", 6)[0].value, "America/New_York")
})

test("a US zone is found by its name and keeps the cities beside it", () => {
  const options = Model.zoneOptions(catalog, [])
  assert.strictEqual(Model.searchZones(options, "pacific", 6)[0].label, "Pacific Time")
  assert.ok(labels(Model.searchZones(options, "los", 6)).includes("Los Angeles"))
})

test("a named zone carries a place, and one already on the list is not offered", () => {
  const pacific = Model.searchZones(Model.zoneOptions(catalog, []), "pst", 6)[0]
  assert.strictEqual(pacific.lat, 34.05)
  const added = Model.addZone([], pacific.value, pacific.label, pacific)
  assert.strictEqual(added[0].label, "Pacific Time")
  assert.deepStrictEqual(Model.searchZones(Model.zoneOptions(catalog, added), "pst", 6), [])
})
