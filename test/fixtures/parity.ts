// Run by test/parity.test.ts in a `bun test` of its own: every test here fails,
// which would fail that suite; the check reads how each failure is reported.
import { Effect, Schema } from "effect"
import { it } from "../../src/index.ts"

it.live("a test over its own timeout", () => Effect.never, 50)

it.live(
  "a test over its own timeout whose finalizer dies",
  () =>
    Effect.acquireRelease(Effect.void, () => Effect.die(new Error("the finalizer died"))).pipe(
      Effect.andThen(Effect.never)
    ),
  50
)

// @ts-expect-error: a property returns a boolean or nothing; the check at runtime is what is tested
it.prop("a property returning an Effect", [Schema.Int], () => Effect.succeed(true), {
  arbitrary: { runs: 1, seed: "prop-effect" }
})
