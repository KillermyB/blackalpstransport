"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AvailabilityResponse } from "@/lib/booking/types";
import type { VehicleId } from "@/lib/fleet";
import type { LocalMonth, Range } from "./dates";

type Entry = { failed: boolean; busy: readonly Range[] };
const empty: readonly Range[] = [];
const RETRY_MS = 3_000;

/** Heures prises d'un véhicule pour un mois ; `null` si l'agenda n'a pas répondu. */
async function load(key: string, round: number): Promise<Range[] | null> {
  const [vehicule, mois] = key.split("/");
  try {
    const res = await fetch(`/api/disponibilites?mois=${mois}&vehicule=${vehicule}${round ? `&relire=${round}` : ""}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const data = (await res.json()) as AvailabilityResponse;
    if (!data.ok) return null;
    return data.busy.map((b) => ({ start: Date.parse(b.start), end: Date.parse(b.end) })).filter((b) => b.end > b.start);
  } catch {
    return null;
  }
}

/**
 * Heures prises des véhicules possibles, pour les mois demandés. Un véhicule n'est
 * demandé que si les précédents ont déjà des courses ce mois-là : sinon, l'un d'eux suffit.
 * Sans réponse, le calendrier reste utilisable : un nouvel essai part seul, puis un autre à chaque question (`visit`).
 */
export function useAvailability(vehicles: readonly VehicleId[], months: readonly LocalMonth[], visit: string) {
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const asked = useRef(new Set<string>());
  const retried = useRef(new Set<string>());
  const timers = useRef(new Set<number>());
  const [round, setRound] = useState(0);
  const [attempt, setAttempt] = useState(0);

  const keys = [...new Set(months)].flatMap((m) => {
    const enough = vehicles.findIndex((v) => entries[`${v}/${m}`]?.failed !== false || !entries[`${v}/${m}`].busy.length);
    return vehicles.slice(0, enough < 0 ? vehicles.length : enough + 1).map((v) => `${v}/${m}`);
  });
  const wanted = keys.join(",");

  useEffect(() => {
    for (const key of wanted ? wanted.split(",") : []) {
      const id = `${round}:${key}`;
      if (asked.current.has(id)) continue;
      asked.current.add(id);
      load(key, round).then((busy) => {
        setEntries((prev) => ({ ...prev, [key]: { failed: !busy, busy: busy ?? prev[key]?.busy ?? empty } }));
        if (busy) return;
        asked.current.delete(id);
        if (retried.current.has(id)) return;
        retried.current.add(id);
        const timer = window.setTimeout(() => { timers.current.delete(timer); setAttempt((n) => n + 1); }, RETRY_MS);
        timers.current.add(timer);
      });
    }
  }, [wanted, round, attempt, visit]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  /** Un calendrier par véhicule, dans le même ordre. */
  const calendars = vehicles.map((v) => Object.entries(entries).flatMap(([k, e]) => (k.startsWith(`${v}/`) ? e.busy : empty)));
  /** L'agenda n'a pas répondu pour au moins un des mois montrés. */
  const silent = keys.some((k) => entries[k]?.failed);
  const refresh = useCallback(() => setRound((r) => r + 1), []);
  return { calendars, silent, refresh };
}
