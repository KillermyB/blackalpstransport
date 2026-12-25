"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import { storyTimes } from "./story-time";

const hours = (n: number) => `${n}\u00A0heure${n > 1 ? "s" : ""}`;

/**
 * Les vingt-quatre heures d'une story. Instagram affiche son âge en haut de l'image : on le reporte
 * sur la règle, et la page dit jusqu'à quand l'offre se lit. La page statique montre 12:00, une
 * phrase vraie à n'importe quelle heure ; l'heure suisse la remplace ensuite, à largeur égale.
 */
export function StoryDay() {
  const [now, setNow] = useState<number | null>(null);
  const [age, setAge] = useState(0);
  const id = useId();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(Date.now());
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

  const story = now === null
    ? { from: { day: "aujourd’hui", time: "12:00" }, until: { day: "demain", time: "12:00" }, left: 24 }
    : storyTimes(now, age);
  const published = age ? `Une story publiée il y a ${hours(age)}` : "Une story publiée à cette heure";
  const gone = age ? `disparaît dans ${hours(story.left)}` : "n’est plus visible à cette heure";

  return (
    <div className="lm-day">
      <p className="lm-day-row">
        <span className="lm-day-note">{published}</span>{" "}
        <span className="lm-day-line"><span>{story.from.day}</span> <span className="nums">{story.from.time}</span></span>
      </p>
      <div className="lm-age">
        <label htmlFor={id}>
          Vous en regardez une&nbsp;? Reportez l’âge indiqué en haut de la story.
        </label>
        <span aria-hidden className="lm-age-value nums">{age}&nbsp;h</span>
        <input
          id={id}
          type="range"
          min={0}
          max={23}
          value={age}
          autoComplete="off"
          onChange={(e) => setAge(Number(e.target.value))}
          aria-valuetext={`${published}, ${gone}\u00A0: ${story.until.day} ${story.until.time}`}
          style={{ "--at": age / 23 } as CSSProperties}
        />
      </div>
      <p className="lm-day-row">
        <span className="lm-day-note">{gone}</span>{" "}
        <span className="lm-day-line text-granit"><span>{story.until.day}</span> <span className="nums">{story.until.time}</span></span>
      </p>
    </div>
  );
}
