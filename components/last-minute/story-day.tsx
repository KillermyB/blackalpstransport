"use client";

import { useEffect, useState } from "react";

const zurich = new Intl.DateTimeFormat("fr-CH", { timeZone: "Europe/Zurich", hour: "2-digit", minute: "2-digit" });

/**
 * Une story publiée maintenant, et la même heure demain. La phrase reste vraie avec n'importe
 * quelle heure : la page statique affiche 12:00, puis l'heure suisse la remplace, à largeur égale.
 */
export function StoryDay() {
  const [time, setTime] = useState("12:00");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setTime(zurich.format(new Date()));
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    tick();
    // Les minuteries dorment quand l'onglet est caché : on remet à l'heure au retour.
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      tick();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, []);

  return (
    <dl className="lm-day">
      <div className="lm-day-row">
        <dt className="lm-day-note">Une story publiée à cette heure</dt>
        <dd className="lm-day-line"><span>aujourd’hui</span> <span className="nums">{time}</span></dd>
      </div>
      <div className="lm-day-row">
        <dt className="lm-day-note">n’est plus visible à cette heure</dt>
        <dd className="lm-day-line text-granit"><span>demain</span> <span className="nums">{time}</span></dd>
      </div>
    </dl>
  );
}
