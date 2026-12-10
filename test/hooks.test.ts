import { Effect } from "effect"
import { afterAll, assert, beforeAll, beforeEach, describe, it } from "../src/index.ts"

// Hooks that return an Effect run it, as `@effect/vitest`'s do: in a scope of
// its own, closed after the suite (`beforeAll`) or after each test
// (`beforeEach`). A function a hook returns (or its Effect succeeds with) is a
// cleanup, run at the same point, as in Vitest.

const events: Array<string> = []

describe("beforeAll returning an Effect", () => {
  beforeAll(() =>
    Effect.acquireRelease(
      Effect.sync(() => events.push("all acquired")),
      () => Effect.sync(() => events.push("all released"))
    )
  )

  it("runs it before the suite's tests, and keeps its scope open", () => {
    assert.deepStrictEqual(events, ["all acquired"])
  })

  it("for every test of the suite", () => {
    assert.deepStrictEqual(events, ["all acquired"])
  })
})

describe("after a suite whose beforeAll returned an Effect", () => {
  it("its scope closed after the suite", () => {
    assert.deepStrictEqual(events, ["all acquired", "all released"])
  })
})

describe("beforeEach returning an Effect", () => {
  const each: Array<string> = []

  beforeEach(() =>
    Effect.acquireRelease(
      Effect.sync(() => each.push("acquired")),
      () => Effect.sync(() => each.push("released"))
    )
  )

  it("runs it before the test", () => {
    assert.deepStrictEqual(each, ["acquired"])
  })

  it("and closes its scope after the test", () => {
    assert.deepStrictEqual(each, ["acquired", "released", "acquired"])
  })
})

describe("hooks returning a cleanup", () => {
  const cleanups: Array<string> = []

  beforeAll(() => () => {
    cleanups.push("all")
  })
  beforeEach(() => Effect.succeed(() => cleanups.push("each")))

  it("runs the beforeEach cleanup after the test", () => {
    assert.deepStrictEqual(cleanups, [])
  })

  it("before the next one", () => {
    assert.deepStrictEqual(cleanups, ["each"])
  })

  afterAll(() => {
    // Bun runs `afterAll` hooks in the order they were registered, so the
    // beforeAll's cleanup (registered first) has run by now.
    assert.deepStrictEqual(cleanups, ["each", "each", "all"])
  })
})

describe("plain hooks", () => {
  let value = 0

  beforeAll(async () => {
    await Promise.resolve()
    value = 1
  })
  beforeEach(() => {
    value += 1
  })

  it("still run as Bun's", () => {
    assert.strictEqual(value, 2)
  })
})

it("a hook's failing Effect fails its suite and closes its scope", () => {
  const run = Bun.spawnSync([process.execPath, "test", `${import.meta.dir}/fixtures/hook-failure.ts`], {
    stdout: "pipe",
    stderr: "pipe"
  })
  const output = run.stderr.toString()
  assert.strictEqual(run.exitCode, 1)
  assert.include(output, "the hook failed")
  // Bun lists only failures when it runs under an agent, so count them.
  assert.match(output, /^ 1 pass$/m)
  assert.match(output, /^ 1 fail$/m)
}, 20_000)
