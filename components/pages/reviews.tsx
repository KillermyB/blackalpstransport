import type { Metadata } from "next";
import { ReviewForm } from "@/components/reviews/form";
import { ReviewList } from "@/components/reviews/list";
import { CtaBand } from "@/components/site/cta-band";
import { isConfigured } from "@/lib/booking/google";
import { isEmailConfigured } from "@/lib/email/resend";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const reviewsMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Avis des clients", "Client reviews"),
  description: pick(lang)(
    "Vous avez voyagé avec Black Alps Transport\u00A0? Donnez votre avis en une minute, et lisez ceux des autres clients.",
    "Have you travelled with Black Alps Transport? Leave a review in a minute, and read what other clients say about their rides.",
  ),
  alternates: alternates(lang, "/avis"),
});

/** Le client qui vient de voyager arrive ici par l'e-mail du lendemain : le formulaire d'abord, les avis ensuite. */
export function ReviewsPage({ lang }: { lang: Lang }) {
  return (
    <>
      <ReviewForm linked={isConfigured() || isEmailConfigured()} />
      <ReviewList lang={lang} />
      <CtaBand lang={lang} title={pick(lang)("À votre tour de voyager", "Your turn to travel")} />
    </>
  );
}
