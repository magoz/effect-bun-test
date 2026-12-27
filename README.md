# @magoz/effect-bun-test

[Effect v4](https://effect.website) testing helpers for Bun's native
[`bun:test`](https://bun.sh/docs/cli/test) runner.

The API mirrors [`@effect/vitest`](https://www.npmjs.com/package/@effect/vitest)
(`it.effect`, `it.live`, `layer`, `it.prop`, `flakyTest`, …) so Effect test
suites move between the two runners without rewrites — while keeping Bun's test
runner speed and zero extra runner dependency.

Magoz maintains this package independently. Report bugs and request features
at [magoz/effect-bun-test](https://github.com/magoz/effect-bun-test/issues).

## Installation

Tested on Bun 1.4.5 and 1.5.0. In a project using `effect@^4.2.0`, install
the test helpers and Bun types:

```sh
bun add -d @magoz/effect-bun-test @types/bun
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
- `it.each` spreads the arguments only when every case is an array.
  `it.for` passes each case whole, then the test context.
- `layer(myLayer)(...)` — share a memoized `Layer` across tests, with nested
  `it.layer` and automatic release; `excludeTestServices` supported,
  `concurrent` runs a named block's tests concurrently (`describe.concurrent`),
  and `buildPerTest` builds the layer once per test instead of once per block
- `it.prop` / `it.effect.prop` / `it.live.prop` — property testing via
  `effect/Arbitrary`, accepting `Schema` or `Arbitrary` inputs; pass
  `{ arbitrary: { runs, seed, … } }` as the options to tune the check.
  Use `it.effect.prop` or `it.live.prop` for callbacks that return an Effect.
- `flakyTest` — retry an Effect test for up to a timeout
- `beforeAll` / `beforeEach` — also run a hook that returns an Effect, in a
  scope closed after the suite or the test; a returned cleanup function runs
  then too
- `@magoz/effect-bun-test/utils` — the `@effect/vitest/utils` assertion
  helpers (`assertSome`, `assertSuccess`, `assertExitFailure`, …)
- `assert` — a chai-flavoured assertion covering what Effect suites use from
  Vitest's re-exported `assert`: callable as `assert(value, message)` like
  chai's, plus chai's `isString`, `isNull`, `lengthOf`, `deepInclude`,
  `deepNestedInclude`, `sameMembers`, `isAbove`, … with chai's failure
  messages. `assert.include` checks an object subset using `===` for each
  value. Substring checks require primitive strings on both sides. For
  arrays it keeps `Array.includes`: `NaN` matches itself and holes match
  `undefined`. `notInclude` follows chai's `indexOf` behavior, so both
  assertions pass in those two cases. Deep comparisons check prototypes: a
  class instance and a plain object with the same fields are not deeply
  equal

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

## Compatibility with `@effect/vitest`

- **`addEqualityTesters`** leaves equality unchanged, matching `@effect/vitest`
  4.2.0 and 4.2.1. Compare `Equal` values with `Equal.equals` or the `/utils`
  helpers.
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
- **`TestContext`** — the wrapper supplies its own context (`signal`,
  `onTestFinished`, `onTestFailed`).

## Versioning

The first two version numbers identify the Effect line we test against.
For example, `@magoz/effect-bun-test@4.2.x` requires `effect@^4.2.0`.
The patch number tracks releases of these helpers.

## Releasing

Merge the version bump into `main`, then push `v<version>` to
`magoz/effect-bun-test` at that commit. The Release workflow runs both Bun
versions and publishes the tested tarball to npm with provenance using GitHub
Actions trusted publishing. Keep the npm trusted publisher pointed at
`release.yml`. Reruns skip an identical published version.

Run Release manually on `main` for a dry run. Only a matching stable version
tag on a commit from `main` can publish.

## Credits and license

This project began as a fork of Emilien Bidet's
[voila-voila-dev/effect-bun-test](https://github.com/voila-voila-dev/effect-bun-test).
Emilien and contributors designed and wrote the original Bun port. It builds on
the Effect team's `@effect/vitest` and uses Vitest's `each` typing.
See [LICENSE](./LICENSE) for the MIT notices.
