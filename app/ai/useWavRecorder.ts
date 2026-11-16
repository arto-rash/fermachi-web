"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/** Speech needs no more; it keeps a minute of voice under 2 MB. */
const RATE = 16_000;
const MAX_MS = 60_000;

type State = "idle" | "recording";

/**
 * Hold-to-talk recorder. Records mono 16 kHz WAV with Web Audio (not
 * MediaRecorder, whose webm/mp4 output differs per browser and which the
 * transcription model can't all read). `supported` is false where the browser
 * has no microphone API.
 */
export function useWavRecorder() {
  const [state, setState] = useState<State>("idle");
  const ctx = useRef<AudioContext | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const node = useRef<ScriptProcessorNode | null>(null);
  const chunks = useRef<Float32Array[]>([]);
  const started = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopRef = useRef<() => Promise<{ wav: Blob; ms: number } | null>>(async () => null);

  // Known only in the browser; the server render says no, so both agree.
  const supported = useSyncExternalStore(noop, hasMic, () => false);

  const cleanup = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    node.current?.disconnect();
    stream.current?.getTracks().forEach((t) => t.stop());
    void ctx.current?.close().catch(() => {});
    node.current = null;
    stream.current = null;
    ctx.current = null;
  };

  /** Throws when the microphone is refused. */
  const start = useCallback(async () => {
    if (state === "recording") return;
    const media = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new Ctor();
    const source = ac.createMediaStreamSource(media);
    const proc = ac.createScriptProcessor(4096, 1, 1);
    chunks.current = [];
    proc.onaudioprocess = (e) => chunks.current.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    source.connect(proc);
    proc.connect(ac.destination);
    ctx.current = ac;
    stream.current = media;
    node.current = proc;
    started.current = Date.now();
    setState("recording");
    timer.current = setTimeout(() => void stopRef.current(), MAX_MS);
  }, [state]);

  /** Stops and returns the WAV, or null if nothing was recorded. */
  const stop = useCallback(async (): Promise<{ wav: Blob; ms: number } | null> => {
    const ac = ctx.current;
    if (!ac) return null;
    const rate = ac.sampleRate;
    const ms = Date.now() - started.current;
    cleanup();
    setState("idle");
    const samples = merge(chunks.current);
    chunks.current = [];
    if (samples.length === 0) return null;
    return { wav: encodeWav(downsample(samples, rate, RATE), RATE), ms };
  }, []);
  // The one-minute limit stops through this (set after render, not during).
  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  /** Drop the recording (the user slid away). */
  const cancel = useCallback(() => {
    cleanup();
    chunks.current = [];
    setState("idle");
  }, []);

  return { supported, recording: state === "recording", start, stop, cancel };
}

const noop = () => () => {};
function hasMic(): boolean {
  return !!navigator.mediaDevices?.getUserMedia && !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);
}

function merge(parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function downsample(input: Float32Array, from: number, to: number): Float32Array {
  if (from <= to) return input;
  const ratio = from / to;
  const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    // Average the source samples this output sample covers (a cheap low-pass).
    const a = Math.floor(i * ratio);
    const b = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = a; j < b; j++) sum += input[j];
    out[i] = sum / Math.max(1, b - a);
  }
  return out;
}

function encodeWav(samples: Float32Array, rate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
