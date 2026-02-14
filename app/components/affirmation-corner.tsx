"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

type AffirmationSource = "ai" | "fallback";

type AffirmationResponse = {
  affirmation: string;
  generatedAt: string;
  source: AffirmationSource;
};

type StoredAffirmation = AffirmationResponse & {
  hourKey: string;
};

const STORAGE_KEY = "ahana-hourly-affirmation";

function hourKeyFor(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}`;
}

function countdownToNextHour(date: Date): string {
  const next = new Date(date);
  next.setMinutes(60, 0, 0);
  const totalSeconds = Math.max(
    0,
    Math.ceil((next.getTime() - date.getTime()) / 1000),
  );
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function readStoredAffirmation(): StoredAffirmation | null {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const candidate = parsed as Partial<StoredAffirmation>;
    if (
      typeof candidate.affirmation === "string" &&
      typeof candidate.generatedAt === "string" &&
      (candidate.source === "ai" || candidate.source === "fallback") &&
      typeof candidate.hourKey === "string"
    ) {
      return candidate as StoredAffirmation;
    }
  } catch {
    return null;
  }

  return null;
}

export default function AffirmationCorner() {
  const [now, setNow] = useState(() => new Date());
  const [affirmation, setAffirmation] = useState(
    "Loading Ahana's next affirmation...",
  );
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showBreakMessage, setShowBreakMessage] = useState(false);
  const [breakMessageKey, setBreakMessageKey] = useState(0);

  const hourKey = useMemo(() => hourKeyFor(now), [now]);
  const countdown = useMemo(() => countdownToNextHour(now), [now]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const fetchAffirmation = async (targetHourKey: string) => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/affirmation", {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error(`Affirmation request failed with ${response.status}`);
      }

      const data: unknown = await response.json();
      if (!data || typeof data !== "object") {
        throw new Error("Invalid response payload.");
      }

      const parsed = data as Partial<AffirmationResponse>;
      if (
        typeof parsed.affirmation !== "string" ||
        typeof parsed.generatedAt !== "string" ||
        (parsed.source !== "ai" && parsed.source !== "fallback")
      ) {
        throw new Error("Invalid affirmation fields.");
      }

      const nextAffirmation = parsed.affirmation;
      const nextGeneratedAt = parsed.generatedAt;
      const nextSource = parsed.source;

      setAffirmation(nextAffirmation);
      setGeneratedAt(nextGeneratedAt);

      const nextStored: StoredAffirmation = {
        affirmation: nextAffirmation,
        generatedAt: nextGeneratedAt,
        source: nextSource,
        hourKey: targetHourKey,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStored));
    } catch {
      setAffirmation(
        "Ahana, you are doing amazing work every hour. I love you deeply and I am always proud of you.",
      );
      setGeneratedAt(new Date().toISOString());
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const stored = readStoredAffirmation();
    if (stored && stored.hourKey === hourKey) {
      setAffirmation(stored.affirmation);
      setGeneratedAt(stored.generatedAt);
      return;
    }

    void fetchAffirmation(hourKey);
  }, [hourKey]);

  const onBreakClick = () => {
    setShowBreakMessage(true);
    setBreakMessageKey((current) => current + 1);
  };

  return (
    <main className="corner-screen">
      <div className="pixel-layer" aria-hidden />
      <span className="pixel-heart heart-a" aria-hidden />
      <span className="pixel-heart heart-b" aria-hidden />
      <span className="pixel-heart heart-c" aria-hidden />
      <span className="pixel-heart heart-d" aria-hidden />

      <section className="corner-card">
        <p className="pixel-tag">Made with love</p>
        <h1 className="corner-title">Ahana&apos;s Little Corner of affirmations</h1>

        <p className="time-label">Local time</p>
        <p className="time-value">
          {now.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </p>

        <div className="status-grid">
          <article className="status-tile">
            <p className="tile-label">Next affirmation in</p>
            <p className="tile-value">{countdown}</p>
          </article>
          <article className="status-tile cat-tile">
            <p className="cat-heading">This is how you make me feel</p>
            <Image
              className="cat-gif"
              src="/cat-jump.gif"
              alt="Happy happy cat meme"
              width={120}
              height={120}
              unoptimized
            />
          </article>
        </div>

        <article className={`affirmation-box${isRefreshing ? " is-loading" : ""}`}>
          <p>{affirmation}</p>
        </article>

        <div className="bottom-row">
          <div className="button-row">
            <button
              type="button"
              className="refresh-button"
              onClick={() => void fetchAffirmation(hourKey)}
              disabled={isRefreshing}
            >
              {isRefreshing ? "Writing..." : "New affirmation now"}
            </button>
            <button type="button" className="break-button" onClick={onBreakClick}>
              Taking a break
            </button>
          </div>
          {showBreakMessage && (
            <p
              key={breakMessageKey}
              className="break-message"
              role="status"
              aria-live="polite"
            >
              Drink some water, Watch some brainrot, Give your mind some time to
              breathe &lt;3
            </p>
          )}
          <p className="generated-at">
            {generatedAt
              ? `Last note: ${new Date(generatedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Waiting for first note..."}
          </p>
        </div>
      </section>
    </main>
  );
}
