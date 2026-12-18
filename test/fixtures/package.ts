import { assert, it } from "@magoz/effect-bun-test"
import { assertSome } from "@magoz/effect-bun-test/utils"
import { Effect, Option } from "effect"

it.effect("uses the installed helpers with the consumer's Effect", () =>
  Effect.gen(function*() {
    const value = yield* Effect.succeed("hello")
    assert.isString(value)
    assertSome(Option.some(value), "hello")
  }))
