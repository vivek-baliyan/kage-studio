import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "../src/duration.js";

test("seconds", () => assert.equal(parseDuration("90s"), 90));
test("minutes", () => assert.equal(parseDuration("5m"), 300));
test("hours", () => assert.equal(parseDuration("2h"), 7200));
test("hours and minutes", () => assert.equal(parseDuration("1h30m"), 5400));
test("all three units", () => assert.equal(parseDuration("1h0m15s"), 3615));
test("rejects junk", () => assert.throws(() => parseDuration("soon")));
