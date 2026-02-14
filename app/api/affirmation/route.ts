import { NextResponse } from "next/server";

type AffirmationSource = "ai" | "fallback";

type OpenAIRequest = {
  model: string;
  temperature: number;
  max_output_tokens: number;
  input: Array<{
    role: "system" | "user";
    content: Array<{
      type: "input_text";
      text: string;
    }>;
  }>;
};

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function pickOne(items: readonly string[]): string {
  const index = Math.floor(Math.random() * items.length);
  return items[index] ?? items[0] ?? "";
}

function buildFallbackAffirmation(): string {
  const openers = [
    "Ahana, every hour shows how committed you are to your dreams.",
    "Ahana, your steady effort is beautiful and brave.",
    "Ahana, you keep showing up with so much strength.",
    "Ahana, your hard work is shining brighter every hour.",
    "Ahana, You're gonna make this CA exam your bitch!"
  ] as const;

  const middles = [
    "Your focus and kindness make everything around you better.",
    "You are building something meaningful with every small step.",
    "Even when it feels heavy, your consistency is powerful.",
    "The way you push forward is inspiring and deeply admirable.",
  ] as const;

  const closers = [
    "I love you deeply and I believe in you always.",
    "You are loved by me, and I am proud of you.",
    "I made this corner to remind you that you are loved.",
    "Please remember: I love you, and you are never alone.",
    "you make me so horny jsyk :3"
  ] as const;

  return `${pickOne(openers)} ${pickOne(middles)} ${pickOne(closers)}`;
}

function extractText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Record<string, unknown>;
  if (typeof data.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }

  if (!Array.isArray(data.output)) {
    return null;
  }

  for (const outputItem of data.output) {
    if (!outputItem || typeof outputItem !== "object") {
      continue;
    }

    const item = outputItem as Record<string, unknown>;
    if (!Array.isArray(item.content)) {
      continue;
    }

    for (const contentBlock of item.content) {
      if (!contentBlock || typeof contentBlock !== "object") {
        continue;
      }

      const block = contentBlock as Record<string, unknown>;
      const textCandidate = block.text;
      if (typeof textCandidate === "string" && textCandidate.trim()) {
        return textCandidate.trim();
      }

      const altCandidate = block.output_text;
      if (typeof altCandidate === "string" && altCandidate.trim()) {
        return altCandidate.trim();
      }
    }
  }

  return null;
}

function sanitizeAffirmation(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

async function generateWithOpenAI(): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const requestBody: OpenAIRequest = {
    model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
    temperature: 0.95,
    max_output_tokens: 120,
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text: [
              "You write short, warm affirmations.",
              "Each affirmation must mention that Ahana is working hard and she is loved by me, the app developer.",
              "Keep it to 1-2 sentences and under 45 words.",
              "Do not include quotes, hashtags, bullet points, or markdown.",
            ].join(" "),
          },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: "Create one fresh affirmation now.",
          },
        ],
      },
    ],
  };

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    return null;
  }

  const payload: unknown = await response.json();
  const text = extractText(payload);
  if (!text) {
    return null;
  }

  return sanitizeAffirmation(text);
}

async function buildAffirmationResponse() {
  let source: AffirmationSource = "fallback";
  let affirmation = buildFallbackAffirmation();

  try {
    const aiAffirmation = await generateWithOpenAI();
    if (aiAffirmation) {
      source = "ai";
      affirmation = aiAffirmation;
    }
  } catch {
    source = "fallback";
  }

  return NextResponse.json({
    affirmation,
    generatedAt: new Date().toISOString(),
    source,
  });
}

export async function GET() {
  return buildAffirmationResponse();
}

export async function POST() {
  return buildAffirmationResponse();
}
