import assert from "node:assert/strict";
import test from "node:test";
import { getMandiApiKey, handleMandiRequest } from "./mandiService.mjs";

const request = () => new Request("http://localhost/api/mandi");

test("resolves either supported API key variable and the legacy alias", () => {
  assert.equal(getMandiApiKey({ DATA_GOV_API_KEY: " primary ", VITE_DATA_GOV_API_KEY: "secondary" }), "primary");
  assert.equal(getMandiApiKey({ DATA_GOV_API_KEY: " ", VITE_DATA_GOV_API_KEY: "secondary" }), "secondary");
  assert.equal(getMandiApiKey({ DATA_GOV_IN_API_KEY: "legacy" }), "legacy");
});

test("reports a missing key without calling data.gov.in", async () => {
  let called = false;
  const response = await handleMandiRequest(request(), "", async () => {
    called = true;
    throw new Error("fetch should not run");
  });

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "missing_credentials",
    fallbackReason: "Missing API key",
  });
  assert.equal(called, false);
});

test("reports timeout and HTTP status fallback reasons", async () => {
  const timeoutResponse = await handleMandiRequest(request(), "test-key", async () => {
    throw new DOMException("request timed out", "TimeoutError");
  });
  assert.equal((await timeoutResponse.json()).fallbackReason, "data.gov.in timeout");

  const statusResponse = await handleMandiRequest(request(), "test-key", async () => new Response("", { status: 429 }));
  assert.equal((await statusResponse.json()).fallbackReason, "HTTP 429");
});

test("requests the AGMARKNET resource with the configured key and 100-record JSON limit", async () => {
  let upstreamUrl;
  const response = await handleMandiRequest(request(), "test-key", async (url) => {
    upstreamUrl = new URL(url);
    return Response.json({ records: [], total: 0 });
  });

  assert.equal(response.status, 200);
  assert.equal(upstreamUrl.origin + upstreamUrl.pathname, "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070");
  assert.equal(upstreamUrl.searchParams.get("api-key"), "test-key");
  assert.equal(upstreamUrl.searchParams.get("format"), "json");
  assert.equal(upstreamUrl.searchParams.get("limit"), "100");
});
