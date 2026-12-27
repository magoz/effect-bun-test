/**
 * Effect testing helpers for Bun's native `bun:test` runner.
 *
 * The API mirrors `@effect/vitest` (`it.effect`, `it.live`, `layer`,
 * `it.prop`, `flakyTest`, …) so Effect test suites can move between the two
 * runners without rewrites.
 *
 * @since 4.0.0
 */
import type * as Duration from "effect/Duration"
import type * as Effect from "effect/Effect"
import type * as Layer from "effect/Layer"
import type * as Schema from "effect/Schema"
import type * as Scope from "effect/Scope"
import type * as Arbitrary from "effect/Arbitrary"
import * as chai from "./internal/chai.ts"
import * as internal from "./internal/internal.ts"
import * as utils from "./utils.ts"

import * as bt from "bun:test"
import * as nodeAssert from "node:assert"

/**
 * Re-exported primitives from Bun's built-in test runner.
 *
 * Bun does not currently support `export ... from "bun:test"`, so each symbol
 * is re-exported via a const binding.
 *
 * @since 4.0.0
 */
export const afterAll = bt.afterAll
/** @since 4.0.0 */
export const afterEach = bt.afterEach
/**
 * Bun's `beforeAll`, which also runs a hook that returns an Effect, as
 * `@effect/vitest`'s does: in a scope of its own, closed after the suite. The
 * Effect must not require any other services. A cleanup function the hook
 * returns, or its Effect succeeds with, runs then too, as in Vitest.
 *
 * The scope closes at the hook's place among the suite's `afterAll` hooks,
 * which Bun runs in the order they were registered; Vitest closes it after
 * them all. An Effect that outlives the hook's timeout is interrupted when
 * the scope closes, not when the timeout fires.
 *
 * @since 4.0.0
 */
export const beforeAll: (
  fn: (() => unknown) | ((done: (error?: unknown) => void) => void),
  options?: number | { readonly timeout?: number }
) => void = internal.effectBeforeAll
/**
 * Bun's `beforeEach`, which also runs a hook that returns an Effect, as
 * `@effect/vitest`'s does: in a scope of its own, closed after the test and its
 * `afterEach` hooks. The Effect must not require any other services. A cleanup
 * function the hook returns, or its Effect succeeds with, runs then too, as in
 * Vitest.
 *
 * In a concurrent test, where Bun allows no `onTestFinished`, the scope closes
 * after the suite instead. An Effect that outlives the hook's timeout is
 * interrupted when the scope closes, not when the timeout fires.
 *
 * @since 4.0.0
 */
export const beforeEach: (
  fn: (() => unknown) | ((done: (error?: unknown) => void) => void),
  options?: number | { readonly timeout?: number }
) => void = internal.effectBeforeEach
/** @since 4.0.0 */
export const describe = bt.describe
/** @since 4.0.0 */
export const expect = bt.expect
/** @since 4.0.0 */
export const jest = bt.jest
/** @since 4.0.0 */
export const mock = bt.mock
/** @since 4.0.0 */
export const setSystemTime = bt.setSystemTime
/** @since 4.0.0 */
export const spyOn = bt.spyOn
/** @since 4.0.0 */
export const test = bt.test

// chai's `assert(value, message)`: fails when `value` is falsy.
function assertTruthy(value: unknown, message?: string): asserts value {
  if (message !== undefined) {
    nodeAssert.ok(value, message)
  } else {
    nodeAssert.ok(value)
  }
}

/**
 * A chai-flavoured `assert` covering the surface `@effect/vitest` re-exports
 * from Vitest, so suites using `assert.strictEqual`, `assert.include`, … port
 * unchanged. Like chai's, it is also callable: `assert(value, message)` fails
 * when `value` is falsy. The chai methods (`isNull`, `lengthOf`, `deepInclude`,
 * `sameMembers`, …) fail with chai's messages. Unlike chai, deep comparisons
 * check prototypes: a class instance and a plain object with the same fields
 * are not deeply equal.
 *
 * @since 4.0.0
 */
export const assert: {
  (value: unknown, message?: string): asserts value
  readonly fail: (message: string) => void
  readonly strictEqual: <A>(actual: A, expected: A, message?: string) => void
  readonly deepStrictEqual: <A>(actual: A, expected: A, message?: string) => void
  readonly notDeepStrictEqual: <A>(actual: A, expected: A, message?: string) => void
  readonly isTrue: (self: unknown, message?: string) => void
  readonly isFalse: (self: boolean, message?: string) => void
  /**
   * Object needles match a subset of properties, comparing each value with `===`.
   * Arrays use `Array.includes`: `NaN` matches itself and holes match `undefined`.
   */
  readonly include: (actual: string | object | undefined, expected: unknown, message?: string) => void
  readonly match: (actual: string, regExp: RegExp) => void
  readonly instanceOf: (value: unknown, constructor: abstract new(...args: any) => any, message?: string) => void
  readonly isDefined: <A>(a: A | undefined) => void
  readonly isUndefined: <A>(a: A | undefined) => void
  readonly throws: (thunk: () => void, error?: Error | ((u: unknown) => undefined)) => void
  readonly doesNotThrow: (thunk: () => void, message?: string) => void
  readonly ok: (value: unknown, message?: string) => asserts value
  readonly equal: <A>(actual: A, expected: A, message?: string) => void
  readonly notStrictEqual: <A>(actual: A, expected: A, message?: string) => void
  readonly deepEqual: <A>(actual: A, expected: A, message?: string) => void
  readonly notDeepEqual: <A>(actual: A, expected: A, message?: string) => void
  readonly isNull: (value: unknown, message?: string) => asserts value is null
  readonly isNotNull: <A>(value: A, message?: string) => asserts value is Exclude<A, null>
  readonly isArray: (value: unknown, message?: string) => void
  /** Accepts primitive and boxed strings. */
  readonly isString: (value: unknown, message?: string) => void
  readonly lengthOf: (
    value: { readonly length: number } | { readonly size: number },
    length: number,
    message?: string
  ) => void
  readonly isEmpty: (value: unknown, message?: string) => void
  readonly isNotEmpty: (value: unknown, message?: string) => void
  readonly isAbove: (value: number | Date, bound: number | Date, message?: string) => void
  readonly isAtLeast: (value: number | Date, bound: number | Date, message?: string) => void
  readonly isBelow: (value: number | Date, bound: number | Date, message?: string) => void
  readonly isAtMost: (value: number | Date, bound: number | Date, message?: string) => void
  readonly notInclude: (haystack: string | object, needle: unknown, message?: string) => void
  readonly deepInclude: (haystack: string | object, needle: unknown, message?: string) => void
  /** Like `deepInclude`, but an object needle's keys are paths: `{ "a.b[0]": 1 }`. */
  readonly deepNestedInclude: (haystack: string | object | undefined, needle: unknown, message?: string) => void
  readonly notProperty: (value: unknown, property: PropertyKey, message?: string) => void
  readonly includeMembers: <A>(superset: ReadonlyArray<A>, subset: ReadonlyArray<A>, message?: string) => void
  readonly sameMembers: <A>(actual: ReadonlyArray<A>, expected: ReadonlyArray<A>, message?: string) => void
  readonly sameDeepMembers: <A>(actual: ReadonlyArray<A>, expected: ReadonlyArray<A>, message?: string) => void
} = Object.assign(assertTruthy, {
  fail: utils.fail,
  strictEqual: utils.strictEqual,
  deepStrictEqual: utils.deepStrictEqual,
  notDeepStrictEqual: utils.notDeepStrictEqual,
  isTrue: utils.assertTrue,
  isFalse: utils.assertFalse,
  include: chai.include,
  match: utils.assertMatch,
  instanceOf: utils.assertInstanceOf,
  isDefined: utils.assertDefined,
  isUndefined: utils.assertUndefined,
  throws: utils.throws,
  doesNotThrow: utils.doesNotThrow,
  ok: assertTruthy,
  equal: chai.equal,
  notStrictEqual: chai.notStrictEqual,
  deepEqual: chai.deepEqual,
  notDeepEqual: chai.notDeepEqual,
  isNull: chai.isNull,
  isNotNull: chai.isNotNull,
  isArray: chai.isArray,
  isString: chai.isString,
  lengthOf: chai.lengthOf,
  isEmpty: chai.isEmpty,
  isNotEmpty: chai.isNotEmpty,
  isAbove: chai.isAbove,
  isAtLeast: chai.isAtLeast,
  isBelow: chai.isBelow,
  isAtMost: chai.isAtMost,
  notInclude: chai.notInclude,
  deepInclude: chai.deepInclude,
  deepNestedInclude: chai.deepNestedInclude,
  notProperty: chai.notProperty,
  includeMembers: chai.includeMembers,
  sameMembers: chai.sameMembers,
  sameDeepMembers: chai.sameDeepMembers
})

/**
 * A stand-in for Vitest's `TestContext`, supplied by the test wrapper.
 *
 * The `signal` aborts when the wrapper-managed timeout fires, interrupting the
 * test's Effect fiber so its finalizers run — something Bun's own timeout
 * cannot do.
 *
 * @since 4.0.0
 */
export interface TestContext {
  readonly signal: AbortSignal
  onTestFinished(fn: () => void | Promise<void>): void
  onTestFailed(fn: () => void | Promise<void>): void
}

/**
 * Options accepted by every test registrar in this package.
 *
 * @since 4.0.0
 */
export interface TestOptions {
  readonly timeout?: number
  readonly retry?: number
  readonly repeats?: number
  readonly skip?: boolean
  readonly only?: boolean
  readonly todo?: boolean
  readonly fails?: boolean
}

/**
 * @since 4.0.0
 */
export type API = TestCollectorCallable

/**
 * @since 4.0.0
 */
export interface TestCollectorCallable {
  (
    name: string,
    fn: (ctx: TestContext) => unknown | Promise<unknown>,
    options?: number | TestOptions
  ): void
  (
    name: string,
    options: TestOptions,
    fn: (ctx: TestContext) => unknown | Promise<unknown>
  ): void
}

// After Vitest's `ExtractEachCallbackArgs`: the arguments a readonly tuple case
// (`as const`) spreads into.
type ExtractEachCallbackArgs<T extends ReadonlyArray<unknown>> = {
  1: [T[0]]
  2: [T[0], T[1]]
  3: [T[0], T[1], T[2]]
  4: [T[0], T[1], T[2], T[3]]
  5: [T[0], T[1], T[2], T[3], T[4]]
  6: [T[0], T[1], T[2], T[3], T[4], T[5]]
  7: [T[0], T[1], T[2], T[3], T[4], T[5], T[6]]
  8: [T[0], T[1], T[2], T[3], T[4], T[5], T[6], T[7]]
  9: [T[0], T[1], T[2], T[3], T[4], T[5], T[6], T[7], T[8]]
  10: [T[0], T[1], T[2], T[3], T[4], T[5], T[6], T[7], T[8], T[9]]
  fallback: Array<T extends ReadonlyArray<infer U> ? U : never>
}[
  T extends Readonly<[unknown]> ? 1
    : T extends Readonly<[unknown, unknown]> ? 2
    : T extends Readonly<[unknown, unknown, unknown]> ? 3
    : T extends Readonly<[unknown, unknown, unknown, unknown]> ? 4
    : T extends Readonly<[unknown, unknown, unknown, unknown, unknown]> ? 5
    : T extends Readonly<[unknown, unknown, unknown, unknown, unknown, unknown]> ? 6
    : T extends Readonly<[unknown, unknown, unknown, unknown, unknown, unknown, unknown]> ? 7
    : T extends Readonly<[unknown, unknown, unknown, unknown, unknown, unknown, unknown, unknown]> ? 8
    : T extends Readonly<[unknown, unknown, unknown, unknown, unknown, unknown, unknown, unknown, unknown]> ? 9
    : T extends Readonly<[unknown, unknown, unknown, unknown, unknown, unknown, unknown, unknown, unknown, unknown]> ? 10
    : "fallback"
]

/**
 * A parameterized test registrar, mirroring Vitest's `test.each`: when every
 * case is an array, each is spread into the test function's arguments;
 * otherwise each case is passed whole. The test gets no context.
 *
 * @since 4.0.0
 */
export interface TestEach {
  <T extends Array<unknown> | [unknown]>(cases: ReadonlyArray<T>): (
    name: string,
    fn: (...args: T) => unknown | Promise<unknown>,
    options?: number | TestOptions
  ) => void
  <T extends ReadonlyArray<unknown>>(cases: ReadonlyArray<T>): (
    name: string,
    fn: (...args: ExtractEachCallbackArgs<T>) => unknown | Promise<unknown>,
    options?: number | TestOptions
  ) => void
  <T>(cases: ReadonlyArray<T>): (
    name: string,
    fn: (...args: Array<T>) => unknown | Promise<unknown>,
    options?: number | TestOptions
  ) => void
}

/**
 * A parameterized test registrar, mirroring Vitest's `test.for`: each case is
 * passed whole, followed by the test context.
 *
 * @since 4.0.0
 */
export interface TestFor {
  <T>(cases: ReadonlyArray<T>): {
    (name: string, fn: (value: T, ctx: TestContext) => unknown | Promise<unknown>, options?: number | TestOptions): void
    (name: string, options: TestOptions, fn: (value: T, ctx: TestContext) => unknown | Promise<unknown>): void
  }
}

/**
 * The full test collector surface: the callable registrar plus the chained
 * helpers (`skip`, `only`, `each`, `describe`, ...).
 *
 * @since 4.0.0
 */
export interface Collector extends TestCollectorCallable {
  readonly skip: TestCollectorCallable & { readonly each: TestEach }
  readonly only: TestCollectorCallable
  readonly todo: (name: string) => void
  readonly skipIf: (condition: unknown) => TestCollectorCallable
  readonly runIf: (condition: unknown) => TestCollectorCallable
  readonly fails: TestCollectorCallable
  readonly each: TestEach
  readonly for: TestFor
  readonly describe: typeof bt.describe
}

/**
 * @since 4.0.0
 */
export namespace BunTest {
  /**
   * @since 4.0.0
   */
  export interface TestFunction<A, E, R, TestArgs extends Array<any>> {
    (...args: TestArgs): Effect.Effect<A, E, R>
  }

  /**
   * @since 4.0.0
   */
  export interface Test<R> {
    <A, E>(
      name: string,
      self: TestFunction<A, E, R, [TestContext]>,
      timeout?: number | TestOptions
    ): void
  }

  /**
   * @since 4.0.0
   */
  export type Arbitraries =
    | Array<Schema.Schema<any> | Arbitrary.Arbitrary<any>>
    | { [K in string]: Schema.Schema<any> | Arbitrary.Arbitrary<any> }

  type ArbitraryValue<A> = A extends Schema.Schema<infer T> ? T
    : A extends Arbitrary.Arbitrary<infer T> ? T
    : never

  /**
   * @since 4.0.0
   */
  export interface Tester<R> extends BunTest.Test<R> {
    skip: BunTest.Test<R>
    skipIf: (condition: unknown) => BunTest.Test<R>
    runIf: (condition: unknown) => BunTest.Test<R>
    only: BunTest.Test<R>
    each: <T>(
      cases: ReadonlyArray<T>
    ) => <A, E>(name: string, self: TestFunction<A, E, R, [T, TestContext]>, timeout?: number | TestOptions) => void
    fails: BunTest.Test<R>

    /**
     * Runs an Effectful property test using Schema or Arbitrary inputs.
     *
     * **Details**
     *
     * Returning `false` or completing with any non-interruption failure falsifies the property and triggers shrinking.
     * This includes typed Effect failures, thrown exceptions, and defects such as failed assertions. Effect
     * interruption continues to interrupt the test.
     *
     * The wrapper-managed timeout interrupts the Effect fiber running generation, property evaluation, and shrinking.
     * Effect finalizers run during that interruption.
     *
     * **Gotchas**
     *
     * A timeout cannot preempt a synchronous JavaScript callback that does not return.
     *
     * @since 4.0.0
     */
    prop: <const Arbs extends Arbitraries, A, E>(
      name: string,
      arbitraries: Arbs,
      self: TestFunction<
        A,
        E,
        R,
        [
          {
            [K in keyof Arbs]: ArbitraryValue<Arbs[K]>
          },
          TestContext
        ]
      >,
      timeout?:
        | number
        | TestOptions & {
          arbitrary?: Arbitrary.CheckOptions
        }
    ) => void
  }

  /**
   * @since 4.0.0
   */
  export interface MethodsNonLive<R = never> extends Collector {
    readonly effect: BunTest.Tester<R | Scope.Scope>
    readonly flakyTest: <A, E, R2>(
      self: Effect.Effect<A, E, R2 | Scope.Scope>,
      timeout?: Duration.Input
    ) => Effect.Effect<A, never, R2>
    readonly layer: <R2, E>(layer: Layer.Layer<R2, E, R>, options?: {
      readonly concurrent?: boolean
      readonly timeout?: Duration.Input
      readonly buildPerTest?: boolean
    }) => {
      (f: (it: BunTest.MethodsNonLive<R | R2>) => void): void
      (
        name: string,
        f: (it: BunTest.MethodsNonLive<R | R2>) => void
      ): void
    }

    /**
     * Runs a synchronous property test using Schema or Arbitrary inputs.
     *
     * **Details**
     *
     * Returning `false` or throwing falsifies the property and triggers shrinking. Returning `true` or `undefined`
     * passes for that generated input. Other return values are rejected; use `it.effect.prop` for Effect callbacks.
     *
     * @since 4.0.0
     */
    readonly prop: <const Arbs extends Arbitraries>(
      name: string,
      arbitraries: Arbs,
      self: (
        properties: {
          [K in keyof Arbs]: ArbitraryValue<Arbs[K]>
        },
        ctx: TestContext
      ) => boolean | void,
      timeout?:
        | number
        | TestOptions & {
          arbitrary?: Arbitrary.CheckOptions
        }
    ) => void
  }

  /**
   * @since 4.0.0
   */
  export interface Methods<R = never> extends MethodsNonLive<R> {
    readonly live: BunTest.Tester<Scope.Scope | R>
    readonly layer: <R2, E>(layer: Layer.Layer<R2, E, R>, options?: {
      readonly concurrent?: boolean
      readonly memoMap?: Layer.MemoMap
      readonly timeout?: Duration.Input
      readonly excludeTestServices?: boolean
      readonly buildPerTest?: boolean
    }) => {
      (f: (it: BunTest.MethodsNonLive<R | R2>) => void): void
      (
        name: string,
        f: (it: BunTest.MethodsNonLive<R | R2>) => void
      ): void
    }
  }
}

/**
 * Leaves equality unchanged, as in `@effect/vitest` 4.2.0 and 4.2.1. Compare values
 * that implement the `Equal` trait with `Equal.equals` (or the helpers in
 * `@magoz/effect-bun-test/utils`) instead.
 *
 * @since 4.0.0
 */
export const addEqualityTesters: () => void = internal.addEqualityTesters

/**
 * @since 4.0.0
 */
export const effect: BunTest.Tester<Scope.Scope> = internal.effect

/**
 * @since 4.0.0
 */
export const live: BunTest.Tester<Scope.Scope> = internal.live

/**
 * Share a `Layer` between multiple tests, optionally wrapping the tests in a
 * `describe` block if a name is provided.
 *
 * Pass `buildPerTest: true` to build the layer once per test instead of once
 * per block: each test gets new services, released when it finishes, while
 * services from an enclosing `layer` block stay shared. A build failure fails
 * only that test, and blocks nested in a per-test block are built per test as
 * well. `timeout` has no effect on a per-test block, whose build counts
 * against the test's own timeout.
 *
 * @since 4.0.0
 *
 * ```ts
 * import { assert, layer } from "@magoz/effect-bun-test"
 * import { Effect, Layer, Context } from "effect"
 *
 * class Foo extends Context.Service<Foo, "foo">()("Foo") {
 *   static layer = Layer.succeed(Foo, "foo")
 * }
 *
 * layer(Foo.layer)("layer", (it) => {
 *   it.effect("adds context", () =>
 *     Effect.gen(function*() {
 *       const foo = yield* Foo
 *       assert.strictEqual(foo, "foo")
 *     }))
 * })
 * ```
 */
export const layer: <R, E>(
  layer_: Layer.Layer<R, E>,
  options?: {
    readonly concurrent?: boolean
    readonly memoMap?: Layer.MemoMap
    readonly timeout?: Duration.Input
    readonly excludeTestServices?: boolean
    readonly buildPerTest?: boolean
  }
) => {
  (f: (it: BunTest.MethodsNonLive<R>) => void): void
  (name: string, f: (it: BunTest.MethodsNonLive<R>) => void): void
} = internal.layer

/**
 * @since 4.0.0
 */
export const flakyTest: <A, E, R>(
  self: Effect.Effect<A, E, R | Scope.Scope>,
  timeout?: Duration.Input
) => Effect.Effect<A, never, R> = internal.flakyTest

/**
 * @since 4.0.0
 */
export const prop: BunTest.Methods["prop"] = internal.prop

/**
 * @since 4.0.0
 */
export const it: BunTest.Methods = internal.makeMethods(internal.defaultApi)

/**
 * @since 4.0.0
 */
export const makeMethods: (it: Collector) => BunTest.Methods = internal.makeMethods

/**
 * @since 4.0.0
 */
export const describeWrapped: (name: string, f: (it: BunTest.Methods) => void) => void = internal.describeWrapped
