"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AvailabilityResponse } from "@/lib/booking/types";
import type { VehicleId } from "@/lib/fleet";
import type { LocalMonth, Range } from "./dates";

type Entry = { configured: boolean; busy: Range[] };
const nothing: Entry = { configured: false, busy: [] };

async function load(key: string, round: number): Promise<Entry> {
  const [vehicule, mois] = key.split("/");
  try {
    const res = await fetch(`/api/disponibilites?mois=${mois}&vehicule=${vehicule}${round ? `&relire=${round}` : ""}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const data = (await res.json()) as AvailabilityResponse;
    if (!data.ok || !data.configured) return nothing;
    const busy = data.busy
      .map((b) => ({ start: Date.parse(b.start), end: Date.parse(b.end) }))
      .filter((b) => b.end > b.start);
    return { configured: true, busy };
  } catch {
    // Sans réponse de l'agenda, le calendrier reste utilisable.
    return nothing;
  }
}

/**
 * Plages occupées du véhicule pour les mois demandés.
 * `off` : agenda non relié ou injoignable pour au moins un des mois.
 */
export function useAvailability(vehicle: VehicleId | null, months: LocalMonth[]) {
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const asked = useRef(new Set<string>());
  const [round, setRound] = useState(0);
  const wanted = vehicle ? [...new Set(months)].map((m) => `${vehicle}/${m}`).join(",") : "";

  useEffect(() => {
    if (!wanted) return;
    for (const key of wanted.split(",")) {
      const id = `${round}:${key}`;
      if (asked.current.has(id)) continue;
      asked.current.add(id);
      load(key, round).then((entry) => setEntries((prev) => ({ ...prev, [key]: entry })));
    }
  }, [wanted, round]);

  const busy = useMemo(
    () => Object.entries(entries).filter(([k]) => k.startsWith(`${vehicle}/`)).flatMap(([, e]) => e.busy),
    [entries, vehicle],
  );
  const known = wanted ? wanted.split(",").map((k) => entries[k]) : [];
  const status = !vehicle
    ? ("idle" as const)
    : known.some((e) => !e)
      ? ("loading" as const)
      : known.every((e) => e.configured)
        ? ("live" as const)
        : ("off" as const);
  const refresh = useCallback(() => setRound((r) => r + 1), []);
  return { busy, status, refresh };
}
