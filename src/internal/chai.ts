/**
 * The chai `assert` methods Effect suites call through `@effect/vitest`'s
 * re-exported `assert`, built on Node's `assert` (no chai dependency). Each
 * one fails with chai's message, prefixed with the caller's message as chai
 * does (`custom: expected 1 to equal null`).
 *
 * Deep comparisons (`deepEqual`, `deepInclude`, `sameDeepMembers`, …) use
 * `util.isDeepStrictEqual`, which checks prototypes and an `Error`'s own
 * properties, where chai's deep-eql does not: a class instance and a plain
 * object with the same fields are deeply equal in chai, but not here.
 *
 * @since 4.0.0
 */
import * as nodeAssert from "node:assert"
import { inspect, isDeepStrictEqual, types } from "node:util"

// ----------------------------------------------------------------------------
// Messages
// ----------------------------------------------------------------------------

const quote = (value: string): string => `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n")}'`

/**
 * A value as chai prints it in a message: strings in single quotes, `Map{ … }`
 * and `Set{ … }` collections, `[Function name]`, `Error: message`. Unlike
 * chai, long values are not shortened.
 */
const display = (value: unknown): string => {
  if (typeof value === "string") return quote(value)
  if (typeof value === "function") return `[Function ${value.name === "" ? "(anonymous)" : value.name}]`
  if (value instanceof Error) return `${value.name}: ${value.message}`
  if (value instanceof WeakSet) return "WeakSet{…}"
  return inspect(value, { depth: 4, breakLength: Infinity }).replace(/\b(Map|Set)\(\d+\) \{/g, "$1{")
}

const typeName = (value: unknown): string =>
  value === null ? "null" : Array.isArray(value) ? "array" : typeof value

const fail = (
  description: string,
  message: string | undefined,
  details: { readonly actual?: unknown; readonly expected?: unknown; readonly operator?: string } = {}
): never => {
  throw new nodeAssert.AssertionError({
    message: message === undefined ? description : `${message}: ${description}`,
    actual: details.actual,
    expected: details.expected,
    operator: details.operator ?? "fail"
  })
}

// ----------------------------------------------------------------------------
// Equality
// ----------------------------------------------------------------------------

/** @internal */
export const equal = <A>(actual: A, expected: A, message?: string): void => {
  // chai's `equal` is non-strict, like `==`.
  if (actual != expected) {
    fail(`expected ${display(actual)} to equal ${display(expected)}`, message, { actual, expected, operator: "==" })
  }
}

/** @internal */
export const notStrictEqual = <A>(actual: A, expected: A, message?: string): void => {
  if (actual === expected) {
    fail(`expected ${display(actual)} to not equal ${display(expected)}`, message, {
      actual,
      expected,
      operator: "!=="
    })
  }
}

/** @internal */
export const deepEqual = <A>(actual: A, expected: A, message?: string): void => {
  if (!isDeepStrictEqual(actual, expected)) {
    fail(`expected ${display(actual)} to deeply equal ${display(expected)}`, message, {
      actual,
      expected,
      operator: "deepEqual"
    })
  }
}

/** @internal */
export const notDeepEqual = <A>(actual: A, expected: A, message?: string): void => {
  if (isDeepStrictEqual(actual, expected)) {
    fail(`expected ${display(actual)} to not deeply equal ${display(expected)}`, message, {
      actual,
      expected,
      operator: "notDeepEqual"
    })
  }
}

// ----------------------------------------------------------------------------
// Types
// ----------------------------------------------------------------------------

/** @internal */
export function isNull(value: unknown, message?: string): asserts value is null {
  if (value !== null) {
    fail(`expected ${display(value)} to equal null`, message, { actual: value, expected: null, operator: "===" })
  }
}

/** @internal */
export function isNotNull<A>(value: A, message?: string): asserts value is Exclude<A, null> {
  if (value === null) {
    fail("expected null to not equal null", message, { actual: value, expected: null, operator: "!==" })
  }
}

/** @internal */
export const isArray = (value: unknown, message?: string): void => {
  if (!Array.isArray(value)) {
    fail(`expected ${display(value)} to be an array`, message, { actual: value })
  }
}

/** @internal */
export const isString = (value: unknown, message?: string): void => {
  if (typeof value !== "string" && !types.isStringObject(value)) {
    fail(`expected ${display(value)} to be a string`, message, { actual: value })
  }
}

// ----------------------------------------------------------------------------
// Sizes
// ----------------------------------------------------------------------------

/** @internal */
export const lengthOf = (
  value: { readonly length: number } | { readonly size: number },
  length: number,
  message?: string
): void => {
  if (value instanceof Map || value instanceof Set) {
    if (value.size !== length) {
      fail(`expected ${display(value)} to have a size of ${length} but got ${value.size}`, message, {
        actual: value.size,
        expected: length
      })
    }
    return
  }
  if (value === null || value === undefined || !("length" in Object(value))) {
    return fail(`expected ${display(value)} to have property 'length'`, message, { actual: value })
  }
  const actual: unknown = Reflect.get(Object(value), "length")
  if (actual !== length) {
    fail(`expected ${display(value)} to have a length of ${length} but got ${actual}`, message, {
      actual,
      expected: length
    })
  }
}

const isEmptyValue = (value: unknown, message: string | undefined): boolean => {
  if (typeof value === "string") return value.length === 0
  if (typeof value === "function") {
    return fail(`.empty was passed a function${value.name === "" ? "" : ` ${value.name}`}`, message)
  }
  if (value === null || typeof value !== "object") {
    return fail(`.empty was passed non-string primitive ${display(value)}`, message)
  }
  if (value instanceof WeakMap || value instanceof WeakSet) {
    return fail(".empty was passed a weak collection", message)
  }
  if (Array.isArray(value)) return value.length === 0
  if (value instanceof Map || value instanceof Set) return value.size === 0
  return Object.keys(value).length === 0
}

/** @internal */
export const isEmpty = (value: unknown, message?: string): void => {
  if (!isEmptyValue(value, message)) {
    fail(`expected ${display(value)} to be empty`, message, { actual: value })
  }
}

/** @internal */
export const isNotEmpty = (value: unknown, message?: string): void => {
  if (isEmptyValue(value, message)) {
    fail(`expected ${display(value)} not to be empty`, message, { actual: value })
  }
}

// ----------------------------------------------------------------------------
// Comparisons
// ----------------------------------------------------------------------------

const compare = (
  name: "above" | "least" | "below" | "most",
  phrase: string,
  holds: (value: number, bound: number) => boolean
) =>
(value: number | Date, bound: number | Date, message?: string): void => {
  if (value instanceof Date) {
    if (!(bound instanceof Date)) fail(`the argument to ${name} must be a date`, message)
  } else if (typeof value === "number") {
    if (typeof bound !== "number") fail(`the argument to ${name} must be a number`, message)
  } else {
    fail(`expected ${display(value)} to be a number or a date`, message, { actual: value })
  }
  if (!holds(Number(value), Number(bound))) {
    fail(`expected ${display(value)} to be ${phrase} ${display(bound)}`, message, { actual: value, expected: bound })
  }
}

/** @internal */
export const isAbove = compare("above", "above", (value, bound) => value > bound)

/** @internal */
export const isAtLeast = compare("least", "at least", (value, bound) => value >= bound)

/** @internal */
export const isBelow = compare("below", "below", (value, bound) => value < bound)

/** @internal */
export const isAtMost = compare("most", "at most", (value, bound) => value <= bound)

// ----------------------------------------------------------------------------
// Inclusion
// ----------------------------------------------------------------------------

type InclusionMethod = "include" | "notInclude" | "deepInclude" | "deepNestedInclude"

type Property = { readonly exists: boolean; readonly value?: unknown }

const propertyAt = (target: unknown, key: string): Property =>
  target !== null && target !== undefined && key in Object(target)
    ? { exists: true, value: Reflect.get(Object(target), key) }
    : { exists: false }

// The keys of a path in chai's nested syntax: `a.b`, `a[0].b`. A backslash makes a dot or a bracket literal.
const pathKeys = (path: string): ReadonlyArray<string> =>
  (path.replace(/([^\\])\[/g, "$1.[").match(/(?:\\\.|[^.])+/g) ?? []).map((part) => {
    const index = /^\[(\d+)\]$/.exec(part)?.[1]
    return index === undefined ? part.replace(/\\([.[\]])/g, "$1") : String(Number(index))
  })

// chai never follows these in a path.
const unreachable = new Set(["constructor", "__proto__", "prototype"])

// Unlike chai, reads a property of a falsy primitive too (`length` of ""): chai finds it, but takes it as null.
const nestedPropertyAt = (target: unknown, path: string): Property => {
  const keys = pathKeys(path)
  if (keys.length === 0 || keys.some((key) => unreachable.has(key))) return { exists: false }
  return keys.reduce<Property>(
    (property, key) => property.exists ? propertyAt(property.value, key) : property,
    { exists: true, value: target }
  )
}

// The property of `haystack` that a needle's `key` names: a path for `deepNestedInclude`.
const propertyFor = (method: InclusionMethod) => method === "deepNestedInclude" ? nestedPropertyAt : propertyAt

/**
 * Whether `haystack` holds `needle` as chai's `include` sees it: a substring,
 * an element of an array or a set, a value of a map, or, for an object
 * needle, each of its properties. `undefined` stands for a combination chai
 * refuses.
 */
const includes = (
  haystack: unknown,
  needle: unknown,
  method: InclusionMethod
): { readonly found: boolean; readonly missing?: string } | undefined => {
  if (typeof haystack === "string") {
    return { found: typeof needle === "string" && haystack.includes(needle) }
  }
  if (haystack === null || typeof haystack !== "object") return undefined
  const deep = method === "deepInclude" || method === "deepNestedInclude"
  const same = deep ? isDeepStrictEqual : (a: unknown, b: unknown) => a === b
  if (Array.isArray(haystack)) {
    // Keep the original include's Array.includes behavior for NaN and sparse arrays.
    return { found: method === "include" ? haystack.includes(needle) : haystack.some((v) => same(v, needle)) }
  }
  if (haystack instanceof Set || haystack instanceof Map) {
    if (!deep) {
      return { found: haystack instanceof Set ? haystack.has(needle) : [...haystack.values()].includes(needle) }
    }
    return { found: [...haystack.values()].some((v) => same(v, needle)) }
  }
  if (haystack instanceof WeakSet) {
    return { found: typeof needle === "object" && needle !== null && haystack.has(needle) }
  }
  if (needle === null || typeof needle !== "object") return undefined
  const property = propertyFor(method)
  for (const key of Object.keys(needle)) {
    const { exists, value } = property(haystack, key)
    if (!exists || !same(value, Reflect.get(needle, key))) {
      return { found: false, missing: key }
    }
  }
  return { found: true }
}

const invalidCombination = (haystack: unknown, needle: unknown, message: string | undefined): never =>
  fail(
    `the given combination of arguments (${typeName(haystack)} and ${typeName(needle)}) is invalid for this ` +
      `assertion. You can use an array, a map, an object, a set, a string, or a weakset instead of a ` +
      typeName(needle),
    message
  )

// The value `needle` holds at `key`, as a message shows it.
const needleAt = (needle: unknown, key: PropertyKey): unknown =>
  typeof needle === "object" && needle !== null ? Reflect.get(needle, key) : undefined

const isKeyedObject = (haystack: unknown): haystack is object =>
  typeof haystack === "object" && haystack !== null && !Array.isArray(haystack) &&
  !(haystack instanceof Set) && !(haystack instanceof Map) && !(haystack instanceof WeakSet)

/** @internal */
export const notInclude = (haystack: string | object, needle: unknown, message?: string): void => {
  const result = includes(haystack, needle, "notInclude")
  if (result === undefined) return invalidCombination(haystack, needle, message)
  if (!result.found) return
  if (isKeyedObject(haystack)) {
    const [key] = typeof needle === "object" && needle !== null ? Object.keys(needle) : []
    // An object needle without properties checks nothing, so chai passes it.
    if (key === undefined) return
    fail(
      `expected ${display(haystack)} to not have property ${display(key)} of ${display(needleAt(needle, key))}`,
      message,
      { actual: haystack, expected: needle }
    )
  }
  fail(`expected ${display(haystack)} to not include ${display(needle)}`, message, {
    actual: haystack,
    expected: needle
  })
}

const assertInclusion = (
  haystack: string | object | undefined,
  needle: unknown,
  message: string | undefined,
  method: Exclude<InclusionMethod, "notInclude">
): void => {
  const deep = method === "include" ? "" : "deep "
  const result = includes(haystack, needle, method)
  if (result === undefined) return invalidCombination(haystack, needle, message)
  if (result.found) return
  if (isKeyedObject(haystack) && result.missing !== undefined) {
    const key = result.missing
    const { exists, value } = propertyFor(method)(haystack, key)
    const property = `${deep}${method === "deepNestedInclude" ? "nested " : ""}property`
    if (!exists) {
      fail(`expected ${display(haystack)} to have ${property} ${display(key)}`, message, {
        actual: haystack,
        expected: needle
      })
    }
    fail(
      `expected ${display(haystack)} to have ${property} ${display(key)} of ${
        display(needleAt(needle, key))
      }, but got ${display(value)}`,
      message,
      { actual: haystack, expected: needle }
    )
  }
  fail(`expected ${display(haystack)} to ${deep}include ${display(needle)}`, message, {
    actual: haystack,
    expected: needle
  })
}

/** @internal */
export const include = (haystack: string | object | undefined, needle: unknown, message?: string): void =>
  assertInclusion(haystack, needle, message, "include")

/** @internal */
export const deepInclude = (haystack: string | object, needle: unknown, message?: string): void =>
  assertInclusion(haystack, needle, message, "deepInclude")

/** @internal */
export const deepNestedInclude = (haystack: string | object | undefined, needle: unknown, message?: string): void =>
  haystack instanceof WeakSet
    ? fail("unable to use .deep.include with WeakSet", message)
    : assertInclusion(haystack, needle, message, "deepNestedInclude")

/** @internal */
export const notProperty = (value: unknown, property: PropertyKey, message?: string): void => {
  if (value === null || value === undefined) return fail("Target cannot be null or undefined.", message)
  if (property in Object(value)) {
    fail(
      `expected ${display(value)} to not have property ${display(property)}`,
      message,
      { actual: value }
    )
  }
}

// ----------------------------------------------------------------------------
// Members
// ----------------------------------------------------------------------------

/** @internal */
export const includeMembers = <A>(superset: ReadonlyArray<A>, subset: ReadonlyArray<A>, message?: string): void => {
  if (!subset.every((member) => superset.includes(member))) {
    fail(`expected ${display(superset)} to be a superset of ${display(subset)}`, message, {
      actual: superset,
      expected: subset
    })
  }
}

// Same members, each matched once: `[1, 1, 2]` and `[1, 2, 2]` differ, as in chai.
const sameMembersBy = (same: (a: unknown, b: unknown) => boolean) =>
<A>(actual: ReadonlyArray<A>, expected: ReadonlyArray<A>, message?: string): void => {
  const remaining = Array.isArray(actual) ? [...actual] : undefined
  const matches = remaining !== undefined && remaining.length === expected.length &&
    expected.every((member) => {
      const index = remaining.findIndex((candidate) => same(candidate, member))
      if (index === -1) return false
      remaining.splice(index, 1)
      return true
    })
  if (!matches) {
    fail(`expected ${display(actual)} to have the same members as ${display(expected)}`, message, {
      actual,
      expected
    })
  }
}

/** @internal */
export const sameMembers = sameMembersBy((a, b) => a === b)

/** @internal */
export const sameDeepMembers = sameMembersBy(isDeepStrictEqual)
