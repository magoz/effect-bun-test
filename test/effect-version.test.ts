import effectPackage from "effect/package.json"
import ownPackage from "../package.json"
import { assert, it } from "../src/index.ts"

// The suite runs against the Effect line `version` names (`<effect major>.<effect
// minor>.<patch>`), the exact one the devDependency pins.
it("runs against the Effect line the package version names", () => {
  const [major, minor] = ownPackage.version.split(".")
  assert.strictEqual(effectPackage.version, ownPackage.devDependencies.effect)
  assert.isTrue(effectPackage.version.startsWith(`${major}.${minor}.`))
})
