import fetch from "node-fetch";

export async function callClaude(prompt) {
  const key = process.env.CLAUDE_API_KEY;
  if (!key) throw new Error("Missing CLAUDE_API_KEY");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.CLAUDE_MODEL || "claude-3-5-sonnet-20240620",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }]
    })
  });

  if (!res.ok) throw new Error(`Claude HTTP ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return String(data?.content?.[0]?.text ?? "");
}
