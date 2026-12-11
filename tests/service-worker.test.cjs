const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../web/sw.js"), "utf8");

function harness({ cachedRequest = null, shell = { offline: true }, fetchImpl }) {
  let fetchHandler;
  let cacheWrites = 0;
  const cache = {
    addAll: async () => {},
    put: async () => { cacheWrites += 1; }
  };
  const context = {
    self: {
      clients: { claim: async () => {} },
      addEventListener(type, handler) {
        if (type === "fetch") fetchHandler = handler;
      }
    },
    caches: {
      open: async () => cache,
      match: async key => key === "./index.html" ? shell : cachedRequest
    },
    fetch: fetchImpl,
    Promise
  };
  vm.runInNewContext(source, context);
  return {
    async run(request) {
      let responsePromise;
      fetchHandler({
        request,
        respondWith(promise) { responsePromise = promise; }
      });
      return responsePromise;
    },
    get cacheWrites() { return cacheWrites; }
  };
}

test("offline navigation receives the cached application shell", async () => {
  const request = { method: "GET", mode: "navigate", url: "https://example.test/" };
  const appShell = { offline: true };
  const run = harness({
    shell: appShell,
    fetchImpl: async () => { throw new Error("offline"); }
  });
  assert.equal(await run.run(request), appShell);
});

test("failed script or stylesheet request is not replaced with HTML", async () => {
  const failure = new Error("network unavailable");
  const request = { method: "GET", mode: "no-cors", url: "https://example.test/app.js" };
  const run = harness({ fetchImpl: async () => { throw failure; } });
  await assert.rejects(run.run(request), error => error.message === failure.message);
});

test("a cached request is returned without a network request", async () => {
  const cached = { cached: true };
  const request = { method: "GET", mode: "no-cors", url: "https://example.test/app.js" };
  let fetched = false;
  const run = harness({
    cachedRequest: cached,
    fetchImpl: async () => { fetched = true; throw new Error("should not fetch"); }
  });
  assert.equal(await run.run(request), cached);
  assert.equal(fetched, false);
});

test("unsuccessful HTTP responses are returned but not cached", async () => {
  const response = { ok: false, status: 404, clone() { return this; } };
  const request = { method: "GET", mode: "no-cors", url: "https://example.test/missing.js" };
  const run = harness({ fetchImpl: async () => response });
  assert.equal(await run.run(request), response);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(run.cacheWrites, 0);
});
