"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type PairingState = {
  id: string;
  code: string;
  qrDataUrl: string;
  expiresAt: string;
};

type Status = "loading" | "waiting" | "paired" | "expired" | "error";

export default function AddPhonePage() {
  const [pairing, setPairing] = useState<PairingState | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function startPairing() {
    setStatus("loading");
    setPairing(null);
    try {
      const res = await fetch("/api/pairing", { method: "POST" });
      if (!res.ok) throw new Error("request failed");
      const data: PairingState = await res.json();
      setPairing(data);
      setStatus("waiting");
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    startPairing();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  useEffect(() => {
    if (!pairing || status !== "waiting") return;

    const tick = () => {
      const left = Math.max(0, Math.floor((new Date(pairing.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) {
        setStatus("expired");
        if (pollRef.current) clearInterval(pollRef.current);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);

    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/pairing/${pairing.id}`);
        const data = await res.json();
        if (data.status === "paired") {
          setStatus("paired");
          clearInterval(pollRef.current!);
          clearInterval(timer);
        } else if (data.status === "expired" || data.status === "not_found") {
          setStatus("expired");
          clearInterval(pollRef.current!);
          clearInterval(timer);
        }
      } catch {
        // ignore transient polling errors
      }
    }, 2000);

    return () => {
      clearInterval(timer);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [pairing, status]);

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-black text-white font-mono px-6">
      <div className="w-full max-w-sm flex flex-col items-center gap-6 text-center">
        <Link href="/" className="self-start text-xs text-zinc-500 hover:text-zinc-300">
          &larr; Back
        </Link>

        <h1 className="text-2xl font-bold text-[#22FF88]">Add phone</h1>

        {status === "loading" && <p className="text-sm text-zinc-400">Generating code&hellip;</p>}

        {status === "error" && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-red-400">Something went wrong.</p>
            <button
              onClick={startPairing}
              className="rounded-md bg-[#22FF88] px-4 py-2 text-sm font-semibold text-black"
            >
              Try again
            </button>
          </div>
        )}

        {pairing && (status === "waiting" || status === "paired") && (
          <>
            <p className="text-sm text-zinc-400">
              Open the RunD app, then scan this QR code or enter the code below.
            </p>

            <div className="rounded-lg bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pairing.qrDataUrl} alt="Pairing QR code" width={220} height={220} />
            </div>

            <div className="flex flex-col items-center gap-1">
              <span className="text-xs uppercase tracking-widest text-zinc-500">Or enter code</span>
              <span className="text-4xl font-bold tracking-[0.3em] text-[#22FF88]">{pairing.code}</span>
            </div>

            {status === "waiting" && (
              <p className="text-xs text-zinc-500">
                Waiting for phone&hellip; expires in {secondsLeft}s
              </p>
            )}

            {status === "paired" && (
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm font-semibold text-[#22FF88]">Phone connected!</p>
                <Link href="/" className="text-xs text-zinc-400 underline">
                  Back to dashboard
                </Link>
              </div>
            )}
          </>
        )}

        {status === "expired" && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-zinc-400">This code expired.</p>
            <button
              onClick={startPairing}
              className="rounded-md bg-[#22FF88] px-4 py-2 text-sm font-semibold text-black"
            >
              Generate new code
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
