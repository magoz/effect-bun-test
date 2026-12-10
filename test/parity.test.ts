import { assert, beforeAll, it } from "../src/index.ts"

// How failures are reported: as `@effect/vitest` 4.2 reports them, except a
// timed-out test's failure, which the wrapper reports as its timeout
// (`runPromise`). The failing tests run in a `bun test` of their own
// (test/fixtures/parity.ts).
let stdout = ""
let stderr = ""

beforeAll(() => {
  const run = Bun.spawnSync([process.execPath, "test", `${import.meta.dir}/fixtures/parity.ts`], {
    stdout: "pipe",
    stderr: "pipe",
    timeout: 20_000
  })
  // Every fixture test fails, so the run must have finished with a failure.
  assert.strictEqual(run.exitCode, 1)
  // Bun reports on stderr; Effect's logger writes to the console's stdout.
  stdout = run.stdout.toString()
  stderr = run.stderr.toString()
}, 25_000)

/** What Bun reported for the failed test `name`: its lines before `(fail) name`. */
const failureOf = (name: string): string => {
  const lines = stderr.split("\n")
  const end = lines.findIndex((line) => line.startsWith(`(fail) ${name} [`))
  assert.isAbove(end, -1, `no failure reported for ${name}`)
  let start = end
  while (start > 0 && !(lines[start - 1] ?? "").startsWith("(fail) ")) start--
  return lines.slice(start, end).join("\n")
}

it("a test over its own timeout fails with that timeout, not an interruption", () => {
  const failure = failureOf("a test over its own timeout")
  assert.include(failure, "Test timed out after 50ms")
  assert.notInclude(failure, "All fibers interrupted without error")
})

it("a test whose finalizer dies after its timeout fails with the timeout first", () => {
  assert.include(failureOf("a test over its own timeout whose finalizer dies"), "Test timed out after 50ms")
})

it("a test's failure is logged even when its timeout interrupted it", () => {
  // One error logged per failure: each test's timeout, the property's
  // failure, and the defect a finalizer raised while its test was interrupted.
  const output = stdout + stderr
  assert.strictEqual(output.match(/\bERROR \(#\d+\)/g)?.length, 4)
  assert.match(stdout, /ERROR \(#\d+\)[^]*?the finalizer died/)
})

it("it.prop refuses a callback that returns an Effect", () => {
  assert.include(
    failureOf("a property returning an Effect"),
    "it.prop callbacks must return boolean or void. Use it.effect.prop for Effect callbacks."
  )
})
