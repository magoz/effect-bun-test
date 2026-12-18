# @magoz/effect-bun-test

[Effect v4](https://effect.website) testing helpers for Bun's native
[`bun:test`](https://bun.sh/docs/cli/test) runner.

The API mirrors [`@effect/vitest`](https://www.npmjs.com/package/@effect/vitest)
(`it.effect`, `it.live`, `layer`, `it.prop`, `flakyTest`, …) so Effect test
suites move between the two runners without rewrites — while keeping Bun's test
runner speed and zero extra runner dependency.

## A maintained fork

This is a maintained fork of
[voila-voila-dev/effect-bun-test](https://github.com/voila-voila-dev/effect-bun-test)
(`@voila.dev/effect-bun-test`) by Emilien Bidet, who did the port of
`@effect/vitest` to `bun:test` this package builds on. Credit for the design
and most of the code is theirs, the Effect team's for the parts ported from
`@effect/vitest`, and Vitest's for its `each` typing (see [LICENSE](./LICENSE)).

We keep it so the suites we run on Bun get fixes when they need them. Every fix
made here is offered upstream too, as its own pull request (those marked "here
only so far" are still to be sent), and this fork follows upstream where
upstream moves.

What differs from upstream:

- `assert` is callable, `assert(value, message)`, as chai's is
  ([upstream #5](https://github.com/voila-voila-dev/effect-bun-test/pull/5))
- plain `it.each` spreads array cases into the test's arguments
  ([upstream #6](https://github.com/voila-voila-dev/effect-bun-test/pull/6)),
  and, here only so far, exactly as Vitest's `test.each` does: spread only
  when every case is an array, else each case passed whole, and no test
  context
- `layer(…, { buildPerTest: true })` builds the layer once per test, as
  `@effect/vitest` 4.0.7+ does
  ([upstream #7](https://github.com/voila-voila-dev/effect-bun-test/pull/7))
- `assert` has the chai methods Effect suites commonly use (`isString`,
  `isNull`, `lengthOf`, `deepInclude`, `sameMembers`, …). `assert.include`
  supports object subsets and reports failures with chai-style messages
  ([upstream #8](https://github.com/voila-voila-dev/effect-bun-test/pull/8));
  `assert.ok` checks truthiness as chai's does
  ([upstream #21](https://github.com/voila-voila-dev/effect-bun-test/pull/21))
- here only so far: a test that Bun's own timeout ends has its Effect
  interrupted and its finalizers run before the next test
- here only so far: `beforeAll` and `beforeEach` run a hook that returns an
  Effect, in a scope closed after the suite or the test, and run a cleanup
  function a hook returns (differences from `@effect/vitest` below)
- here only so far: a test that its own timeout interrupted fails with "Test
  timed out after Nms" (not "All fibers interrupted without error"), standing
  in for Vitest's own timeout error since the wrapper owns the timeout; and, as
  in `@effect/vitest` 4.2, its failures and its finalizers' defects are still
  logged, `it.prop` refuses a callback that returns an Effect (use
  `it.effect.prop`), and `it.for` passes each case whole with the test context
- here only so far: it targets Effect 4.2 (upstream targets 4.0)
- it is not published to npm: pin a commit as a git dependency (below)

## Installation

Pin a commit of this repository (Bun runs the TypeScript sources directly, so
there is no build step):

```sh
bun add -d "github:magoz/effect-bun-test#<commit>" effect
```

The package's entry points are TypeScript files that import with `.ts`
extensions and from `bun:test`, so a project that type-checks them needs
`"moduleResolution": "bundler"`, `"allowImportingTsExtensions": true` (with
`noEmit`) and Bun's types (`@types/bun`). The sources are checked under this
repository's `tsconfig.json`; stricter flags are untested.

## Usage

```ts
import { assert, describe, expect, it, layer } from "@magoz/effect-bun-test"
import { Context, Effect, Layer } from "effect"

// Effect tests run under TestClock + TestConsole
it.effect("swaps eventually", () =>
  Effect.gen(function*() {
    const value = yield* Effect.succeed(1)
    expect(value).toEqual(1)
  }))

// `it.live` runs against the live Clock instead
it.live("hits the real clock", () =>
  Effect.sleep("1 millis"))

// Share a Layer between tests (built once, released after the block)
class Foo extends Context.Service<Foo, "foo">()("Foo") {
  static layer = Layer.succeed(Foo)("foo")
}

layer(Foo.layer)("with foo", (it) => {
  it.effect("adds context", () =>
    Effect.gen(function*() {
      const foo = yield* Foo
      assert.strictEqual(foo, "foo")
    }))
})
```

Run with:

```sh
bun test
```

## Features

- `it.effect` — runs the test under `TestClock` + `TestConsole`, in a `Scope`
- `it.live` — same, against the live services
- `it.effect.skip / .only / .skipIf / .runIf / .fails / .each / .prop`
- `it.each` (cases spread as Vitest's `test.each`) and `it.for` (each case
  whole, then the test context, as Vitest's `test.for`)
- `layer(myLayer)(...)` — share a memoized `Layer` across tests, with nested
  `it.layer` and automatic release; `excludeTestServices` supported,
  `concurrent` runs a named block's tests concurrently (`describe.concurrent`),
  and `buildPerTest` builds the layer once per test instead of once per block
- `it.prop` / `it.effect.prop` / `it.live.prop` — property testing via
  `effect/Arbitrary`, accepting `Schema` or `Arbitrary` inputs; pass
  `{ arbitrary: { runs, seed, … } }` as the options to tune the check
- `flakyTest` — retry an Effect test for up to a timeout
- `beforeAll` / `beforeEach` — also run a hook that returns an Effect, in a
  scope closed after the suite or the test; a returned cleanup function runs
  then too
- `@magoz/effect-bun-test/utils` — the `@effect/vitest/utils` assertion
  helpers (`assertSome`, `assertSuccess`, `assertExitFailure`, …)
- `assert` — a chai-flavoured assertion covering what Effect suites use from
  Vitest's re-exported `assert`: callable as `assert(value, message)` like
  chai's, plus chai's `isString`, `isNull`, `lengthOf`, `deepInclude`,
  `sameMembers`, `isAbove`, … with chai's failure messages. `assert.include`
  checks an object subset using `===` for each value. Substring checks
  require primitive strings on both sides. For arrays it keeps
  `Array.includes`: `NaN` matches itself and holes match `undefined`.
  `notInclude` follows chai's `indexOf` behavior, so both assertions pass
  in those two cases. Deep comparisons check prototypes: a class instance
  and a plain object with the same fields are not deeply equal

### Timeouts actually interrupt fibers

Bun's own test timeout fails the test but cannot stop the Effect running
behind it. A timeout given to the test is owned
by the wrapper instead: when it fires, the test context's `AbortSignal` aborts,
the fiber is interrupted, and its finalizers run — Bun keeps a slightly larger
timeout as a backstop. The test then fails with "Test timed out after Nms"
(ahead of any defect its finalizers raised), in place of the timeout error
Vitest raises itself; only a fiber that takes more than a second more to stop
shows Bun's own timeout message.

A test without its own timeout runs under Bun's (the default, `bunfig.toml`'s
or `--timeout`). When that ends the test, the wrapper aborts its signal once
Bun has finished it (after the test's `afterEach` hooks: Bun gives no signal
when the timeout fires), and the next test waits for the finalizers. Bun
allows no such hook in a concurrent test: there, give the test its own
timeout.

```ts
it.effect("cleans up on timeout", () =>
  Effect.acquireRelease(acquire, release), // release DOES run on timeout
  { timeout: 100 })
```

## Differences from `@effect/vitest`

- **`addEqualityTesters`** is a no-op — `bun:test`'s `expect` does not expose
  `addEqualityTesters`. Compare `Equal` values with `Equal.equals` or the
  `/utils` helpers.
- **Concurrent tests** — Bun allows no `onTestFinished` in a concurrent test,
  so a concurrent test that Bun's own timeout ends leaves its Effect running;
  give such tests their own timeout.
- **Layer lifetime** — an anonymous `layer(…)(it => …)` builds its layer
  before the enclosing suite's tests and releases it at the suite's end;
  `@effect/vitest` 4.2 builds it when a test of the block first runs and
  usually releases it after the block's last test (through Vitest's
  `aroundEach`, which Bun 1.4.5 lacks). Nested `it.layer` blocks reuse the
  enclosing layer through the memo map, not through 4.2's
  `Layer.fromBuildMemo`, so with `excludeTestServices` an unmemoized layer
  (`Layer.fresh`) is rebuilt in nested blocks. Otherwise results are the same;
  resources live longer.
- **`it.for`** has no `skip`, `only` or `concurrent` variants yet.
- **Hook scopes** — a `beforeAll` hook's scope closes at the hook's place among
  the suite's `afterAll` hooks, which Bun runs in the order they were
  registered; `@effect/vitest` closes it after them all. In a concurrent test,
  a `beforeEach` hook's scope closes after the suite, not after the test. A
  hook's Effect that outlives the hook's timeout is interrupted when its scope
  closes, not when the timeout fires.
- **`TestContext`** — Bun doesn't pass a context object to test functions, so
  the wrapper synthesises one (`signal`, `onTestFinished`, `onTestFailed`).

## Versioning

There are no releases: consumers pin a commit. `version` in `package.json`
follows upstream's scheme, `<effect major>.<effect minor>.<patch>`, naming the
Effect line the sources are tested against: `4.2.x` peers on `effect@^4.2.0`
and is tested against the exact `effect` its devDependency pins, which a test
checks.

## License

MIT. See [LICENSE](./LICENSE): voila's copyright, ours, Effectful's for the
code ported from `@effect/vitest`, and Vitest's for the `each` typing.
