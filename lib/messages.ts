import type { Lang } from "@/lib/i18n";
import { phoneIn, site } from "@/lib/site";

/**
 * Les messages d'erreur du site, en anglais. Le serveur et les règles de réservation parlent français ;
 * `say` les traduit au moment de les montrer. Un nombre s'écrit `#`, notre téléphone `{tel}`, notre adresse `{mail}`.
 * Un message nouveau doit entrer ici : tests/messages.test.ts les relève dans le code.
 */
const english: Record<string, string> = {
  // Champs (lib/booking/types.ts, lib/booking/rules.ts)
  "Choisissez une date.": "Choose a date.",
  "Choisissez une heure.": "Choose a time.",
  "Indiquez votre adresse e-mail.": "Enter your email address.",
  "Vérifiez l’adresse e-mail.": "Check the email address.",
  "Indiquez votre numéro de téléphone.": "Enter your phone number.",
  "Vérifiez le numéro de téléphone.": "Check the phone number.",
  "Il manque des chiffres au numéro de téléphone.": "The phone number is missing some digits.",
  "Indiquez le lieu de départ.": "Enter the pick-up address.",
  "Indiquez le lieu d’arrivée.": "Enter the destination.",
  "Le départ et l’arrivée sont au même endroit.": "The pick-up and the destination are the same place.",
  "Indiquez le nombre de passagers.": "Enter the number of passengers.",
  "Au-delà de # passagers, appelez-nous.": "For more than # passengers, call us.",
  "Indiquez la date et l’heure du retour.": "Enter the date and time of the return.",
  "Indiquez la durée souhaitée.": "Enter how long you need us.",
  "Indiquez votre nom.": "Enter your name.",
  "Écrivez votre message.": "Write your message.",
  "Choisissez une note.": "Choose a rating.",
  "Écrivez quelques mots sur votre trajet.": "Write a few words about your ride.",
  "Choisissez un véhicule.": "Choose a vehicle.",
  "Pour un fauteuil roulant, choisissez le Sprinter adapté.": "For a wheelchair, choose the adapted Sprinter.",
  "Ce véhicule accepte # passagers au maximum.": "This vehicle takes up to # passengers.",
  "Comptez aussi les personnes en fauteuil roulant parmi les passagers.": "Count wheelchair users among the passengers too.",
  "Vérifiez ce champ.": "Check this field.",
  "Avec un fauteuil roulant, le Sprinter adapté accueille jusqu’à # passagers.": "With a wheelchair, the adapted Sprinter takes up to # passengers.",

  // Horaire (components/booking)
  "Cette heure n’existe pas ce jour-là (changement d’heure). Choisissez-en une autre.": "This time does not exist on that day (the clocks change). Choose another one.",
  "Ce départ est trop proche pour une demande en ligne. Choisissez une autre heure.": "This is too soon for an online request. Choose another time.",
  "Le retour doit partir après l’arrivée de l’aller.": "The return must leave after the outward ride arrives.",
  "Ce véhicule est déjà réservé à cette heure. Choisissez une autre heure ou un autre véhicule.": "This vehicle is already booked at that time. Choose another time or another vehicle.",
  "Aucun véhicule pour votre groupe n’est libre à cette heure. Choisissez une autre heure.": "No vehicle for your group is free at that time. Choose another time.",
  "Ce départ est trop proche pour une réservation en ligne.": "This is too soon for an online booking.",
  "Cette date est trop lointaine pour une réservation en ligne. Appelez-nous.": "This date is too far ahead for an online booking. Call us.",
  "Cette date n’existe pas.": "This date does not exist.",
  "Le retour doit avoir lieu après l’aller.": "The return must be after the outward ride.",
  "À cette heure, l’aller ne sera pas encore terminé. Choisissez un retour plus tard.": "The outward ride will not be over by then. Choose a later return.",
  "Ce jour est passé. Choisissez-en un autre.": "This day has passed. Choose another one.",
  "Le retour ne peut pas partir avant la fin de l’aller. Choisissez un autre jour.": "The return cannot leave before the outward ride ends. Choose another day.",
  "Choisissez le jour du retour.": "Choose the day of the return.",
  "Choisissez l’heure du retour.": "Choose the time of the return.",
  "Ce véhicule vient d’être réservé à cette heure. Choisissez une autre heure ou un autre véhicule.": "This vehicle has just been booked at that time. Choose another time or another vehicle.",

  // Réponses du serveur (app/api)
  "Vérifiez les champs indiqués.": "Check the highlighted fields.",
  "Vérifiez les informations saisies.": "Check what you have entered.",
  "Trop de demandes sont parties de votre connexion. Réessayez plus tard.": "Too many requests came from your connection. Try again later.",
  "Cette demande doit être envoyée depuis notre site.": "This request must be sent from our website.",
  "La demande n’a pas pu être lue. Rechargez la page.": "We could not read the request. Reload the page.",
  "Votre demande n’a pas pu être envoyée. Écrivez-nous sur WhatsApp ou appelez le {tel}.": "Your request could not be sent. Message us on WhatsApp or call {tel}.",
  "Pour un départ dans moins de # heures, appelez-nous au {tel}.": "To leave in less than # hours, call us on {tel}.",
  "Trop de demandes à la suite. Réessayez plus tard ou appelez le {tel}.": "Too many requests in a row. Try again later or call {tel}.",
  "La réservation en ligne n’est pas encore ouverte. Écrivez-nous sur WhatsApp ou appelez-nous.": "Online booking is not open yet. Message us on WhatsApp or call us.",
  "Nous n’avons pas pu confirmer l’envoi. Vous pouvez renvoyer la même demande dans les dix minutes sans risque de doublon, ou appeler le {tel}.": "We could not confirm that it was sent. You can safely send the same request again within ten minutes, or call {tel}.",
  "Ce véhicule est déjà pris à l’heure du départ. Choisissez une autre heure ou un autre véhicule. Vous changez une demande déjà envoyée ? Appelez-nous au {tel}.": "This vehicle is already taken at the time you leave. Choose another time or another vehicle. Changing a request you have already sent? Call us on {tel}.",
  "Ce véhicule est déjà pris à l’heure du retour. Choisissez une autre heure ou un autre véhicule. Vous changez une demande déjà envoyée ? Appelez-nous au {tel}.": "This vehicle is already taken at the time of the return. Choose another time or another vehicle. Changing a request you have already sent? Call us on {tel}.",
  "Ce trajet est déjà confirmé. Pour le changer, répondez à l’e-mail de confirmation.": "This ride is already confirmed. To change it, reply to the confirmation email.",
  "Vous avez déjà cinq demandes en attente de notre réponse.": "You already have five requests waiting for our reply.",
  "L’agenda n’a pas répondu. Vous pouvez renvoyer la même demande sans risque de doublon, ou appeler le {tel}.": "Our calendar did not respond. You can safely send the same request again, or call {tel}.",
  "Votre demande n’a pas pu être enregistrée. Appelez-nous au {tel}.": "Your request could not be saved. Call us on {tel}.",
  "Ce message doit être envoyé depuis notre site.": "This message must be sent from our website.",
  "Le message n’a pas pu être lu. Rechargez la page.": "We could not read the message. Reload the page.",
  "Votre message n’a pas pu être envoyé. Écrivez-nous à {mail} ou sur WhatsApp.": "Your message could not be sent. Write to us at {mail} or on WhatsApp.",
  "Cet avis doit être envoyé depuis notre site.": "This review must be sent from our website.",
  "L’avis n’a pas pu être lu. Rechargez la page.": "We could not read the review. Reload the page.",
  "Votre avis n’a pas pu être envoyé. Écrivez-nous à {mail} ou sur WhatsApp.": "Your review could not be sent. Write to us at {mail} or on WhatsApp.",
  "Trop d’avis à la suite. Réessayez plus tard.": "Too many reviews in a row. Try again later.",
  "Trop de messages à la suite. Réessayez plus tard ou appelez le {tel}.": "Too many messages in a row. Try again later or call {tel}.",
  "Le formulaire n’est pas encore actif. Écrivez-nous à {mail} ou sur WhatsApp.": "The form is not active yet. Write to us at {mail} or on WhatsApp.",
  "Nous n’avons pas pu confirmer l’envoi. Écrivez-nous à {mail} ou appelez le {tel}.": "We could not confirm that it was sent. Write to us at {mail} or call {tel}.",
};

/** Le message dans la langue de la page. Un message sans traduction, ou déjà traduit, passe tel quel. */
export function say(lang: Lang, message: string): string;
export function say(lang: Lang, message: string | undefined): string | undefined;
export function say(lang: Lang, message: string | undefined) {
  if (lang === "fr" || !message) return message;
  const numbers: string[] = [];
  const key = message
    .replaceAll("\u00A0", " ")
    .replaceAll(site.phone.replaceAll("\u00A0", " "), "{tel}")
    .replaceAll(site.email, "{mail}")
    .replace(/\d+/g, (n) => (numbers.push(n), "#"));
  return english[key]?.replace(/#/g, () => numbers.shift() ?? "").replaceAll("{tel}", phoneIn("en")).replaceAll("{mail}", site.email) ?? message;
}
