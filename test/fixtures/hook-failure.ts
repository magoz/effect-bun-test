// Run by test/hooks.test.ts in a `bun test` of its own: a failing hook fails
// its suite's tests, which would fail that suite.
import { Effect } from "effect"
import { assert, beforeAll, describe, it } from "../../src/index.ts"

let released = false

describe("a beforeAll whose Effect fails", () => {
  beforeAll(() =>
    Effect.acquireRelease(Effect.void, () => Effect.sync(() => released = true)).pipe(
      Effect.andThen(Effect.fail(new Error("the hook failed")))
    )
  )

  it("fails the suite's test", () => {})
})

describe("after it", () => {
  it("its scope closed with the failure", () => {
    assert.isTrue(released)
  })
})
