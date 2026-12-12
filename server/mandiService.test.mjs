import assert from "node:assert/strict";
import test from "node:test";
import { getMandiApiKey, handleMandiRequest } from "./mandiService.mjs";

const request = () => new Request("http://localhost/api/mandi");

test("resolves supported API key variables in precedence order", () => {
  assert.equal(getMandiApiKey({
    DATA_GOV_API_KEY: "primary",
    DATA_GOV_IN_API_KEY: "secondary",
    VITE_DATA_GOV_API_KEY: "third",
    VITE_DATA_GOV_IN_API_KEY: "fourth",
  }), "primary");
  assert.equal(getMandiApiKey({
    DATA_GOV_IN_API_KEY: "secondary",
    VITE_DATA_GOV_API_KEY: "third",
    VITE_DATA_GOV_IN_API_KEY: "fourth",
  }), "secondary");
  assert.equal(getMandiApiKey({ DATA_GOV_API_KEY: " ", VITE_DATA_GOV_API_KEY: "third" }), "third");
  assert.equal(getMandiApiKey({ VITE_DATA_GOV_IN_API_KEY: "fourth" }), "fourth");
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

test("requests normalized AGMARKNET records with encoded filters and the configured query", async () => {
  let upstreamUrl;
  const response = await handleMandiRequest(new Request("http://localhost/api/mandi?state=Tamil%20Nadu"), "test-key", async (url) => {
    upstreamUrl = new URL(url);
    return Response.json({
      records: [{
        state: "Karnataka",
        district: "Mysuru",
        market: "Bandipalya",
        commodity: "Tomato",
        variety: "Hybrid",
        arrival_date: "07/12/2026",
        min_price: "1,200",
        modal_price: "1,500",
        max_price: "1,800",
      }],
      total: "1",
    });
  });

  assert.equal(response.status, 200);
  assert.equal(upstreamUrl.origin + upstreamUrl.pathname, "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070");
  assert.equal(upstreamUrl.searchParams.get("api-key"), "test-key");
  assert.equal(upstreamUrl.searchParams.get("format"), "json");
  assert.equal(upstreamUrl.searchParams.get("limit"), "200");
  assert.equal(upstreamUrl.searchParams.get("filters[state]"), "Tamil Nadu");
  assert.match(upstreamUrl.href, /filters%5Bstate%5D=Tamil\+Nadu/u);
  const payload = await response.json();
  assert.deepEqual(payload.records[0], {
    state: "Karnataka",
    district: "Mysuru",
    market: "Bandipalya",
    commodity: "Tomato",
    variety: "Hybrid",
    arrivalDate: "2026-12-07",
    minPrice: 1200,
    maxPrice: 1800,
    modalPrice: 1500,
  });
  assert.equal(payload.total, 1);
});

test("returns a fallback reason when data.gov.in returns no records", async () => {
  const response = await handleMandiRequest(request(), "test-key", async () => Response.json({ records: [], total: 0 }));
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.fallbackReason, "data.gov.in returned 0 records");
});
