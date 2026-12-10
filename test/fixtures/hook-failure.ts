// Run by test/hooks.test.ts in a `bun test` of its own: hooks that fail or time
// out fail their suite's tests, which would fail that suite.
import { Effect } from "effect"
import { assert, beforeAll, beforeEach, describe, it } from "../../src/index.ts"

const released: Array<string> = []

const holding = (name: string) =>
  Effect.acquireRelease(Effect.void, () => Effect.sync(() => released.push(name)))

describe("a beforeAll whose Effect fails", () => {
  beforeAll(() => holding("failed beforeAll").pipe(Effect.andThen(Effect.fail(new Error("beforeAll failed")))))

  it("fails the suite", () => {})
})

describe("a beforeEach whose Effect fails", () => {
  beforeEach(() => holding("failed beforeEach").pipe(Effect.andThen(Effect.fail(new Error("beforeEach failed")))))

  it("fails the test", () => {})
})

describe("a beforeAll whose Effect outlives its timeout", () => {
  beforeAll(() => holding("timed-out beforeAll").pipe(Effect.andThen(Effect.never)), 50)

  it("fails the suite", () => {})
})

describe("after them", () => {
  it("every hook's scope closed", () => {
    assert.sameMembers(released, ["failed beforeAll", "failed beforeEach", "timed-out beforeAll"])
  })
})
