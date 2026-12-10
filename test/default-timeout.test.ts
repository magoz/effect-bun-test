import { assert, it } from "../src/index.ts"

// Bun's own timeout (no timeout passed to the test) ends the test, but only the
// wrapper can interrupt the Effect behind it. The fixture's first test times
// out; its second checks that the fiber was interrupted and its finalizer ran.
it("interrupts the Effect of a test Bun's default timeout ended, and runs its finalizers", () => {
  const run = Bun.spawnSync([process.execPath, "test", `${import.meta.dir}/fixtures/default-timeout.ts`], {
    stdout: "pipe",
    stderr: "pipe"
  })
  const output = run.stderr.toString()
  assert.strictEqual(run.exitCode, 1)
  // Bun lists only failures when it runs under an agent, so count them.
  assert.include(output, "(fail) a test over Bun's default timeout")
  assert.match(output, /^ 1 pass$/m)
  assert.match(output, /^ 1 fail$/m)
  assert.notInclude(output, "Unhandled error")
}, 20_000)
