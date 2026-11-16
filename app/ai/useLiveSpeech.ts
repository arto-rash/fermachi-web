"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";

/** The browser's speech recognition, where it has one (Chrome, Safari, Edge). */
type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecCtor = new () => Rec;

function ctor(): RecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};

/**
 * Words on screen while the member speaks. The browser's own recognizer
 * shows them as they come; what it hears is only a preview when the server
 * transcription is better (the caller decides). Absent in browsers without
 * one (Firefox): `supported` is false and the caller relies on the recording.
 */
export function useLiveSpeech() {
  const supported = useSyncExternalStore(noop, () => !!ctor(), () => false);
  const rec = useRef<Rec | null>(null);
  const finalText = useRef("");
  const ended = useRef<(() => void) | null>(null);

  /** Start listening; `onText` gets the running transcript (final + interim). */
  const start = useCallback((lang: string, onText: (text: string) => void) => {
    const C = ctor();
    if (!C) return;
    const r = new C();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    finalText.current = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText.current += res[0].transcript;
        else interim += res[0].transcript;
      }
      onText((finalText.current + interim).trim());
    };
    r.onend = () => ended.current?.();
    r.onerror = () => ended.current?.();
    rec.current = r;
    try {
      r.start();
    } catch {
      rec.current = null;
    }
  }, []);

  /** Stop and return what was heard (waits briefly for the last words). */
  const stop = useCallback(async (): Promise<string> => {
    const r = rec.current;
    if (!r) return "";
    rec.current = null;
    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, 1500);
      ended.current = () => {
        clearTimeout(t);
        resolve();
      };
      try {
        r.stop();
      } catch {
        resolve();
      }
    });
    ended.current = null;
    return finalText.current.trim();
  }, []);

  const cancel = useCallback(() => {
    try {
      rec.current?.abort();
    } catch {}
    rec.current = null;
    finalText.current = "";
  }, []);

  return { supported, start, stop, cancel };
}
