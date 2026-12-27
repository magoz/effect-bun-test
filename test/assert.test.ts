import { AssertionError } from "node:assert"
import { assert, describe, expect, it } from "../src/index.ts"

// The expected messages are chai's (`chai` 6.3.0) for the same calls.
const failsWith = (thunk: () => void, message: string) => {
  let thrown: unknown = undefined
  try {
    thunk()
  } catch (error) {
    thrown = error
  }
  if (!(thrown instanceof AssertionError)) throw new Error(`expected an AssertionError, got ${String(thrown)}`)
  expect(thrown.message).toBe(message)
}

it("assert.include keeps strict string needles and Array.includes behavior", () => {
  expect(() => assert.include("a1", 1)).toThrow(AssertionError)
  assert.include([NaN], NaN)
  assert.include(new Array<unknown>(1), undefined)
})

describe("assert (chai methods)", () => {
  it("prefixes chai's message with the caller's", () => {
    failsWith(() => assert.isNull("x", "custom"), "custom: expected 'x' to equal null")
  })

  it("equal", () => {
    assert.equal(1, 1)
    assert.equal<unknown>(1, "1")
    assert.equal<unknown>(null, undefined)
    failsWith(() => assert.equal(1, 2), "expected 1 to equal 2")
    failsWith(() => assert.equal({}, {}), "expected {} to equal {}")
  })

  it("notStrictEqual", () => {
    assert.notStrictEqual<unknown>(1, "1")
    assert.notStrictEqual(Number.NaN, Number.NaN)
    failsWith(() => assert.notStrictEqual(1, 1), "expected 1 to not equal 1")
  })

  it("deepEqual", () => {
    assert.deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })
    assert.deepEqual(new Date(1), new Date(1))
    failsWith(() => assert.deepEqual({ a: 1 }, { a: 2 }), "expected { a: 1 } to deeply equal { a: 2 }")
    failsWith(() => assert.deepEqual<unknown>(1, "1"), "expected 1 to deeply equal '1'")
  })

  it("notDeepEqual", () => {
    assert.notDeepEqual({ a: 1 }, { a: 2 })
    assert.notDeepEqual<unknown>(1, "1")
    failsWith(() => assert.notDeepEqual({ a: [1] }, { a: [1] }), "expected { a: [ 1 ] } to not deeply equal { a: [ 1 ] }")
  })

  it("isNull", () => {
    assert.isNull(null)
    failsWith(() => assert.isNull(1), "expected 1 to equal null")
    failsWith(() => assert.isNull(undefined), "expected undefined to equal null")
  })

  it("isNotNull", () => {
    assert.isNotNull(0)
    assert.isNotNull(undefined)
    failsWith(() => assert.isNotNull(null), "expected null to not equal null")
  })

  it("isArray", () => {
    assert.isArray([])
    failsWith(() => assert.isArray("x"), "expected 'x' to be an array")
  })

  it("isString", () => {
    assert.isString("")
    assert.isString("hello")
    assert.isString(new String("hello"))
    failsWith(() => assert.isString(42, "name"), "name: expected 42 to be a string")
    failsWith(() => assert.isString(null), "expected null to be a string")
    failsWith(() => assert.isString([]), "expected [] to be a string")
  })

  it("lengthOf", () => {
    assert.lengthOf([1, 2], 2)
    assert.lengthOf("ab", 2)
    assert.lengthOf(new Set([1]), 1)
    assert.lengthOf({ length: 2 }, 2)
    failsWith(() => assert.lengthOf([1, 2], 3), "expected [ 1, 2 ] to have a length of 3 but got 2")
    failsWith(() => assert.lengthOf("ab", 3), "expected 'ab' to have a length of 3 but got 2")
    failsWith(() => assert.lengthOf(new Map([[1, 2]]), 2), "expected Map{ 1 => 2 } to have a size of 2 but got 1")
    failsWith(() => assert.lengthOf(new Set([1, 2]), 1), "expected Set{ 1, 2 } to have a size of 1 but got 2")
    failsWith(() => assert.lengthOf(5 as never, 1), "expected 5 to have property 'length'")
  })

  it("isEmpty", () => {
    assert.isEmpty([])
    assert.isEmpty("")
    assert.isEmpty({})
    assert.isEmpty(new Map())
    failsWith(() => assert.isEmpty([1]), "expected [ 1 ] to be empty")
    failsWith(() => assert.isEmpty("a"), "expected 'a' to be empty")
    failsWith(() => assert.isEmpty({ a: 1 }), "expected { a: 1 } to be empty")
    failsWith(() => assert.isEmpty(new Map([[1, 1]])), "expected Map{ 1 => 1 } to be empty")
    failsWith(() => assert.isEmpty(5), ".empty was passed non-string primitive 5")
    failsWith(() => assert.isEmpty(function f() {}), ".empty was passed a function f")
    failsWith(() => assert.isEmpty(new WeakMap()), ".empty was passed a weak collection")
  })

  it("isNotEmpty", () => {
    assert.isNotEmpty([1])
    assert.isNotEmpty("a")
    assert.isNotEmpty({ a: 1 })
    failsWith(() => assert.isNotEmpty([]), "expected [] not to be empty")
    failsWith(() => assert.isNotEmpty(""), "expected '' not to be empty")
    failsWith(() => assert.isNotEmpty({}), "expected {} not to be empty")
    failsWith(() => assert.isNotEmpty(new Map()), "expected Map{} not to be empty")
  })

  it("isAbove", () => {
    assert.isAbove(2, 1)
    assert.isAbove(new Date(2), new Date(1))
    failsWith(() => assert.isAbove(1, 2), "expected 1 to be above 2")
    failsWith(() => assert.isAbove(2, 2), "expected 2 to be above 2")
    failsWith(
      () => assert.isAbove(new Date(1), new Date(2)),
      "expected 1970-01-01T00:00:00.001Z to be above 1970-01-01T00:00:00.002Z"
    )
    failsWith(() => assert.isAbove("a" as never, 2), "expected 'a' to be a number or a date")
    failsWith(() => assert.isAbove(2, "x" as never), "the argument to above must be a number")
    failsWith(() => assert.isAbove(new Date(1), 2), "the argument to above must be a date")
  })

  it("isAtLeast", () => {
    assert.isAtLeast(2, 2)
    assert.isAtLeast(3, 2)
    failsWith(() => assert.isAtLeast(1, 2), "expected 1 to be at least 2")
    failsWith(() => assert.isAtLeast(2, "x" as never), "the argument to least must be a number")
  })

  it("isBelow", () => {
    assert.isBelow(1, 2)
    failsWith(() => assert.isBelow(3, 2), "expected 3 to be below 2")
    failsWith(() => assert.isBelow(2, 2), "expected 2 to be below 2")
  })

  it("isAtMost", () => {
    assert.isAtMost(2, 2)
    assert.isAtMost(1, 2)
    failsWith(() => assert.isAtMost(3, 2), "expected 3 to be at most 2")
    failsWith(() => assert.isAtMost(2, "x" as never), "the argument to most must be a number")
  })

  it("include checks each object property by strict equality", () => {
    const ref = {}
    assert.include({ a: ref, b: 2 }, { a: ref })
    assert.include({ a: 1 }, {})
    assert.include({ a: undefined }, { a: undefined })
    assert.include({}, { toString: Object.prototype.toString })
    failsWith(() => assert.include({}, { a: undefined }, "row"), "row: expected {} to have property 'a'")
    failsWith(
      () => assert.include({ a: 1, b: 2 }, { a: 1, b: 9 }),
      "expected { a: 1, b: 2 } to have property 'b' of 9, but got 2"
    )
    failsWith(
      () => assert.include({ a: {} }, { a: {} }),
      "expected { a: {} } to have property 'a' of {}, but got {}"
    )
  })

  it("include looks for substrings, elements and map values", () => {
    assert.include("abc", "b")
    assert.include([1, 2], 2)
    assert.include(new Set([1]), 1)
    assert.include(new Map([["key", 1]]), 1)
    const ref = {}
    assert.include(new WeakSet([ref]), ref)
    failsWith(() => assert.include(new WeakSet([ref]), {}), "expected WeakSet{…} to include {}")
    failsWith(() => assert.include("abc", "x"), "expected 'abc' to include 'x'")
    failsWith(() => assert.include([1, 2], 3), "expected [ 1, 2 ] to include 3")
  })

  it("include rejects invalid combinations", () => {
    failsWith(
      () => assert.include(undefined, "x"),
      "the given combination of arguments (undefined and string) is invalid for this assertion. " +
        "You can use an array, a map, an object, a set, a string, or a weakset instead of a string"
    )
    failsWith(
      () => assert.include({ a: 1 }, 1),
      "the given combination of arguments (object and number) is invalid for this assertion. " +
        "You can use an array, a map, an object, a set, a string, or a weakset instead of a number"
    )
  })

  it("include and notInclude match NaN in sets and maps", () => {
    const set = new Set([NaN])
    const map = new Map([["k", NaN]])
    assert.include(set, NaN)
    assert.include(map, NaN)
    failsWith(() => assert.notInclude(set, NaN), "expected Set{ NaN } to not include NaN")
    failsWith(() => assert.notInclude(map, NaN), "expected Map{ 'k' => NaN } to not include NaN")
  })

  it("notInclude", () => {
    assert.notInclude([1, 2], 3)
    assert.notInclude("abc", "x")
    assert.notInclude({ a: 1, b: 2 }, { a: 1, b: 3 })
    assert.notInclude(new Set([1]), 2)
    // chai: an object needle without properties checks nothing
    assert.notInclude({ a: 1 }, {})
    assert.notInclude({}, {})
    failsWith(() => assert.notInclude([1, 2], 2), "expected [ 1, 2 ] to not include 2")
    failsWith(() => assert.notInclude("abc", "b"), "expected 'abc' to not include 'b'")
    failsWith(
      () => assert.notInclude({ a: 1, b: 2 }, { a: 1 }),
      "expected { a: 1, b: 2 } to not have property 'a' of 1"
    )
    failsWith(() => assert.notInclude(new Set([1]), 1), "expected Set{ 1 } to not include 1")
    failsWith(() => assert.notInclude(new Map([["k", 1]]), 1), "expected Map{ 'k' => 1 } to not include 1")
    failsWith(
      () => assert.notInclude(5 as never, 1),
      "the given combination of arguments (number and number) is invalid for this assertion. " +
        "You can use an array, a map, an object, a set, a string, or a weakset instead of a number"
    )
  })

  it("deepInclude", () => {
    assert.deepInclude([{ a: 1 }], { a: 1 })
    assert.deepInclude({ a: { b: 1 }, c: 2 }, { a: { b: 1 } })
    assert.deepInclude("abc", "b")
    failsWith(() => assert.deepInclude([{ a: 1 }], { a: 2 }), "expected [ { a: 1 } ] to deep include { a: 2 }")
    failsWith(
      () => assert.deepInclude({ a: { b: 1 } }, { a: { b: 2 } }),
      "expected { a: { b: 1 } } to have deep property 'a' of { b: 2 }, but got { b: 1 }"
    )
    failsWith(() => assert.deepInclude({ a: 1 }, { z: 1 }), "expected { a: 1 } to have deep property 'z'")
    failsWith(() => assert.deepInclude("abc", "x"), "expected 'abc' to deep include 'x'")
    failsWith(
      () => assert.deepInclude(new Map([["k", { a: 1 }]]), { a: 2 }),
      "expected Map{ 'k' => { a: 1 } } to deep include { a: 2 }"
    )
  })

  it("deepNestedInclude", () => {
    assert.deepNestedInclude({ a: { b: [{ c: 1 }, 2] }, d: 3 }, { "a.b[0]": { c: 1 }, d: 3 })
    assert.deepNestedInclude({ a: ["x", "y"] }, { "a[1]": "y", "a.length": 2 })
    assert.deepNestedInclude({ s: "" }, { "s.length": 0 })
    assert.deepNestedInclude([[1], [2]], [2])
    assert.deepNestedInclude({ "a.b": { "[c]": 1 } }, { "a\\.b.\\[c\\]": 1 })
    failsWith(
      () => assert.deepNestedInclude({ a: { b: 1 } }, { "a.b": 2 }),
      "expected { a: { b: 1 } } to have deep nested property 'a.b' of 2, but got 1"
    )
    failsWith(
      () => assert.deepNestedInclude({ a: { b: 1 } }, { "a.c.d": undefined }),
      "expected { a: { b: 1 } } to have deep nested property 'a.c.d'"
    )
    failsWith(
      () => assert.deepNestedInclude({ "a.b": 1 }, { "a.b": 1 }),
      "expected { 'a.b': 1 } to have deep nested property 'a.b'"
    )
    failsWith(
      () => assert.deepNestedInclude({}, { constructor: Object }),
      "expected {} to have deep nested property 'constructor'"
    )
    failsWith(() => assert.deepNestedInclude([{ a: 1 }], { a: 2 }), "expected [ { a: 1 } ] to deep include { a: 2 }")
    const member = {}
    failsWith(
      () => assert.deepNestedInclude(new WeakSet([member]), member),
      "unable to use .deep.include with WeakSet"
    )
  })

  it("notProperty", () => {
    assert.notProperty({ a: 1 }, "b")
    failsWith(() => assert.notProperty({ a: 1 }, "a"), "expected { a: 1 } to not have property 'a'")
    failsWith(() => assert.notProperty({}, "toString"), "expected {} to not have property 'toString'")
    failsWith(() => assert.notProperty("abc", "length"), "expected 'abc' to not have property 'length'")
    failsWith(() => assert.notProperty(null, "a"), "Target cannot be null or undefined.")
  })

  it("includeMembers", () => {
    assert.includeMembers([1, 2, 3], [3, 1])
    assert.includeMembers([1, 2], [2, 2])
    failsWith(() => assert.includeMembers([1, 2, 3], [2, 4]), "expected [ 1, 2, 3 ] to be a superset of [ 2, 4 ]")
    failsWith(
      () => assert.includeMembers([{ a: 1 }], [{ a: 1 }]),
      "expected [ { a: 1 } ] to be a superset of [ { a: 1 } ]"
    )
  })

  it("sameMembers", () => {
    assert.sameMembers([1, 2], [2, 1])
    failsWith(() => assert.sameMembers([1, 2], [2, 3]), "expected [ 1, 2 ] to have the same members as [ 2, 3 ]")
    failsWith(() => assert.sameMembers([1, 2, 2], [1, 2]), "expected [ 1, 2, 2 ] to have the same members as [ 1, 2 ]")
    failsWith(
      () => assert.sameMembers([1, 1, 2], [1, 2, 2]),
      "expected [ 1, 1, 2 ] to have the same members as [ 1, 2, 2 ]"
    )
    failsWith(
      () => assert.sameMembers([{ a: 1 }], [{ a: 1 }]),
      "expected [ { a: 1 } ] to have the same members as [ { a: 1 } ]"
    )
  })

  it("sameDeepMembers", () => {
    assert.sameDeepMembers([{ a: 1 }, { b: 2 }], [{ b: 2 }, { a: 1 }])
    failsWith(
      () => assert.sameDeepMembers([{ a: 1 }], [{ a: 2 }]),
      "expected [ { a: 1 } ] to have the same members as [ { a: 2 } ]"
    )
  })
})
