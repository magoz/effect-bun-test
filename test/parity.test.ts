import { assert, it } from "../src/index.ts"

// How failures are reported, as `@effect/vitest` 4.2 reports them; the
// failing tests run in a `bun test` of their own (test/fixtures/parity.ts).
const output = (() => {
  const run = Bun.spawnSync([process.execPath, "test", `${import.meta.dir}/fixtures/parity.ts`], {
    stdout: "pipe",
    stderr: "pipe"
  })
  // Bun reports on stderr; Effect's logger writes to the console's stdout.
  return run.stdout.toString() + run.stderr.toString()
})()

it("a test over its own timeout fails with that timeout, not an interruption", () => {
  assert.include(output, "(fail) a test over its own timeout")
  assert.include(output, "Test timed out after 50ms")
  assert.notInclude(output, "All fibers interrupted without error")
})

it("a test's failure is logged even when its timeout interrupted it", () => {
  // One error log per failing test, the two interrupted by their timeout
  // included: the timeout, the defect a finalizer raised meanwhile, and the
  // property's failure.
  assert.strictEqual(output.match(/\bERROR \(#\d+\)/g)?.length, 3)
  assert.include(output, "the finalizer died")
})

it("it.prop refuses a callback that returns an Effect", () => {
  assert.include(output, "(fail) a property returning an Effect")
  assert.include(output, "it.prop callbacks must return boolean or void. Use it.effect.prop for Effect callbacks.")
})
