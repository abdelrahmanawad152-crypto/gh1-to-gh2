import assert from "node:assert/strict";

const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(
  /\/+$/,
  ""
);

function parseSseFrames(rawText) {
  const frames = [];
  const blocks = rawText.split(/\r?\n\r?\n/);
  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    let eventName = "message";
    const dataLines = [];
    for (const line of trimmed.split(/\r?\n/)) {
      if (line.startsWith("event:")) {
        eventName = line.slice("event:".length).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice("data:".length).trim());
      }
    }
    if (dataLines.length > 0) {
      frames.push({
        event: eventName,
        data: JSON.parse(dataLines.join("\n")),
      });
    }
  }
  return frames;
}

async function main() {
  console.log(`Testing Hopper API at ${BASE_URL}\n`);

  // 1. GET /api/hopper health check
  const healthRes = await fetch(`${BASE_URL}/api/hopper`);
  assert.equal(
    healthRes.status,
    200,
    `GET /api/hopper failed with status ${healthRes.status}`
  );
  const health = await healthRes.json();
  console.log("1. GET /api/hopper:", {
    ok: health.ok,
    geminiConfigured: health.geminiConfigured,
    model: health.model,
    fallbackModel: health.fallbackModel,
    docsIndexed: health.docsIndexed,
    rosettaEntries: health.rosettaEntries,
    streamingSupported: health.streamingSupported,
    cacheEntries: health.cacheEntries,
  });
  assert.equal(health.ok, true);
  assert.equal(health.streamingSupported, true);
  assert.ok(health.docsIndexed > 0, "Expected docsIndexed > 0");
  assert.ok(health.rosettaEntries > 0, "Expected rosettaEntries > 0");

  // 2. Poisoned-Context Typo Query (JSON)
  const typoQuestion =
    "i use list item them sort item then list item again to extraxt biggest or lowest values";
  const typoBody = {
    question: typoQuestion,
    context: {
      currentTopic: "remove nulls & empty branches",
      intent: "freeform",
    },
  };

  const t2Start = performance.now();
  const typoRes = await fetch(`${BASE_URL}/api/hopper`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(typoBody),
  });
  const t2Ms = Math.round(performance.now() - t2Start);
  assert.equal(
    typoRes.status,
    200,
    `Test 2 failed with status ${typoRes.status}`
  );
  const typoData = await typoRes.json();

  console.log("\n2. Poisoned-Context Typo Query (JSON):", {
    mode: typoData.mode,
    model: typoData.model,
    cached: typoData.cached,
    latencyMs: t2Ms,
    detectedIdiom: typoData.detectedIdiom,
    matchedVideo: typoData.matchedVideo,
    followUpsCount: typoData.followUps?.length,
    citations: typoData.citations?.map((c) => `${c.title} (${c.category}:${c.slug})`),
  });
  console.log("Test 2 Answer Excerpt:\n", typoData.answer.slice(0, 650));

  assert.match(
    typoData.answer,
    /(sort|bounds|extremes|minimum|maximum|pear)/i,
    "Expected answer to address sorting/bounds/extremes/min/max/pears"
  );
  assert.doesNotMatch(
    typoData.answer,
    /(remove nulls|clean tree|empty branches)/i,
    "Expected answer NOT to be hijacked by stale 'remove nulls & empty branches' pill context"
  );
  assert.ok(
    Array.isArray(typoData.followUps) && typoData.followUps.length >= 2,
    "Expected followUps.length >= 2"
  );
  assert.ok(
    Array.isArray(typoData.citations) && typoData.citations.length >= 1,
    "Expected citations.length >= 1"
  );
  assert.equal(typoData.matchedVideo, null, "Expected matchedVideo === null");

  // 3. SSE Streaming Check
  const sseQuestion =
    "how do i keep panel colors attached to breps when i cull every third face";
  const t3Start = performance.now();
  const sseRes = await fetch(`${BASE_URL}/api/hopper`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question: sseQuestion,
      stream: true,
    }),
  });
  assert.equal(
    sseRes.status,
    200,
    `Test 3 SSE failed with status ${sseRes.status}`
  );
  const contentType = sseRes.headers.get("content-type") || "";
  assert.ok(
    contentType.includes("text/event-stream"),
    `Expected Content-Type text/event-stream, got: ${contentType}`
  );

  const rawSse = await sseRes.text();
  const t3Ms = Math.round(performance.now() - t3Start);
  const frames = parseSseFrames(rawSse);

  const metaFrames = frames.filter((f) => f.event === "meta");
  const deltaFrames = frames.filter((f) => f.event === "delta");
  const doneFrames = frames.filter((f) => f.event === "done");

  assert.equal(metaFrames.length, 1, "Expected 1 SSE meta event");
  assert.ok(deltaFrames.length >= 1, "Expected >= 1 SSE delta event");
  assert.equal(doneFrames.length, 1, "Expected 1 SSE done event");

  const streamedText = deltaFrames.map((f) => f.data.text || "").join("");
  assert.doesNotMatch(
    streamedText,
    /<<<FOLLOWUPS>>>|<<<END_FOLLOWUPS>>>/,
    "Raw FOLLOWUPS delimiter leaked into SSE delta stream"
  );

  const donePayload = doneFrames[0].data;
  assert.ok(
    typeof donePayload.answer === "string" && donePayload.answer.length > 0,
    "Expected non-empty done.answer"
  );
  assert.ok(
    Array.isArray(donePayload.followUps) && donePayload.followUps.length >= 2,
    "Expected done.followUps.length >= 2"
  );

  console.log("\n3. SSE Streaming Check:", {
    latencyMs: t3Ms,
    meta: metaFrames[0].data,
    deltaChunks: deltaFrames.length,
    streamedChars: streamedText.length,
    followUps: donePayload.followUps,
  });

  // 4. Multi-Turn Follow-Up Check
  const followUpQuestion =
    "What if I need the curve with the largest length, not just the number?";
  const t4Start = performance.now();
  const followUpRes = await fetch(`${BASE_URL}/api/hopper`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question: followUpQuestion,
      history: [
        { role: "user", content: typoQuestion },
        { role: "assistant", content: typoData.answer },
      ],
    }),
  });
  const t4Ms = Math.round(performance.now() - t4Start);
  assert.equal(
    followUpRes.status,
    200,
    `Test 4 failed with status ${followUpRes.status}`
  );
  const followUpData = await followUpRes.json();

  console.log("\n4. Multi-Turn Follow-Up Check:", {
    mode: followUpData.mode,
    model: followUpData.model,
    cached: followUpData.cached,
    latencyMs: t4Ms,
    followUpsCount: followUpData.followUps?.length,
  });
  console.log("Test 4 Answer Excerpt:\n", followUpData.answer.slice(0, 500));

  assert.match(
    followUpData.answer,
    /(curve|geometry|pear|sort|meta data)/i,
    "Expected multi-turn follow-up to address curve/geometry/Pears/Sort"
  );

  // 5. Cache Hit Check
  const t5Start = performance.now();
  const cacheRes = await fetch(`${BASE_URL}/api/hopper`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(typoBody),
  });
  const t5Ms = Math.round(performance.now() - t5Start);
  assert.equal(
    cacheRes.status,
    200,
    `Test 5 failed with status ${cacheRes.status}`
  );
  const cacheData = await cacheRes.json();

  console.log("\n5. Cache Hit Check:", {
    cached: cacheData.cached,
    latencyMs: t5Ms,
    mode: cacheData.mode,
  });
  assert.equal(cacheData.cached, true, "Expected cached === true on repeat query");
  assert.ok(t5Ms < 1000, `Expected fast cache hit (<1000ms), got ${t5Ms}ms`);

  console.log("\nAll Hopper API verification checks PASSED.");
}

main().catch((err) => {
  console.error("\nVerification FAILED:", err);
  process.exit(1);
});
