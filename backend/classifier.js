const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5";

/**
 * Ask the local Ollama model whether a post is a genuine hiring post.
 * Uses Ollama's structured "format: json" mode so we get parseable output.
 */
export async function classifyPost(text) {
  const prompt = `You are a strict classifier for social media posts.

Decide whether the POST below is a genuine hiring / job-opening post, i.e.
someone (a person, startup, or company) is currently looking to hire,
recruit, or find a collaborator/employee/freelancer for a real role.

Do NOT count posts that are: someone looking for a job themselves,
career advice, generic "future of hiring" commentary, or job-board spam
with no real content.

POST:
"""
${text}
"""

Respond with ONLY a JSON object, no other text:
{"is_hiring": true or false, "reason": "one short sentence"}`;

  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      format: "json",
      options: { temperature: 0 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama request failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  // data.response is a JSON string because of format: "json"
  let parsed;
  try {
    parsed = JSON.parse(data.response);
    console.log(`OLLAMA response : ${JSON.stringify(parsed)}`)
  } catch {
    throw new Error(`Could not parse model output as JSON: ${data.response}`);
  }

  return {
    is_hiring: Boolean(parsed.is_hiring),
    reason: parsed.reason || "",
  };
}