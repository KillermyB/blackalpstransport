import type { Metadata } from "next";
import { LegalPage, translated, type LegalSection } from "@/components/story/legal";
import Link from "@/components/ui/link";
import { alternates } from "@/lib/page-meta";
import { countryIn, mailHref, phoneIn, site, telHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "The data Black Alps Transport receives when you book or write to us, how it is used, where it is stored, and your rights.",
  alternates: alternates("en", "/privacy"),
  robots: { index: true, follow: true },
};

const ext = { target: "_blank", rel: "noopener noreferrer" };

const sections: LegalSection[] = [
  {
    id: "controller",
    title: "Who is responsible for your data",
    body: (
      <>
        <p>
          {site.legalName}, {site.address.street}, {site.address.zip} {site.address.city}, {countryIn("en")}, is
          responsible for the data processing described here, within the meaning of the Swiss Federal Act on Data
          Protection (FADP).
        </p>
        <p>
          For any question about your data: <a href={mailHref}>{site.email}</a> or{" "}
          <a href={telHref} className="nums whitespace-nowrap">{phoneIn("en")}</a>.
        </p>
      </>
    ),
  },
  {
    id: "data",
    title: "The data we receive",
    body: (
      <>
        <p>We receive what you write in our forms:</p>
        <ul>
          <li>
            For a booking: your name, email and phone number, the ride, the dates and times, the vehicle, the number of
            passengers and wheelchairs, the luggage, the flight or train numbers, the name to write on the name board and
            your message.
          </li>
          <li>For a contact request: your name, email, phone number and message.</li>
          <li>
            For a review: your rating, your words, your name, your email and, if you give them, the ride and its reference.
          </li>
          <li>In every case, the language of the page, so that we reply in that language.</li>
        </ul>
        <p>We also receive what you tell us by phone, by email, on WhatsApp or on Instagram.</p>
        <p>If you book for someone else, let that person know that you are sending us their data.</p>
      </>
    ),
  },
  {
    id: "health",
    title: "Wheelchairs and health",
    body: (
      <p>
        Using a wheelchair or needing assistance can reveal something about a person’s health. The law gives this data
        special protection. We use it only to choose the vehicle and prepare the ride. Tell us what is useful for the
        ride, without medical details. You can also tell us by phone.
      </p>
    ),
  },
  {
    id: "use",
    title: "What it is used for",
    body: (
      <>
        <p>
          To organise your ride and reply to you: check that a vehicle is free, set the price, confirm the booking, reach
          you on the day. We also use it to keep our accounts and meet our legal obligations.
        </p>
        <p>
          A review helps us improve our rides. It may appear on this site with its rating, your first name and the ride,
          never with your last name or your email. Ask us to remove it whenever you like.
        </p>
        <p>
          We do not sell your data and we do not use it for advertising. The calendar on the site only shows busy periods,
          with no information about other customers.
        </p>
      </>
    ),
  },
  {
    id: "storage",
    title: "Where it is stored",
    body: (
      <>
        <p>Three technical providers may process this data for us:</p>
        <ul>
          <li>
            Google. Your booking request is entered in the company’s Google calendar, with your contact details. The
            emails the company receives or writes to you may go through its Gmail account.
          </li>
          <li>
            Resend (Plus Five Five, Inc., United States), an email delivery service. Automatic messages may be sent by
            this service: the copy of your request, our reply, the reminder before you leave, the email the day
            after that asks for your review, and the notice the company receives.
          </li>
          <li>
            Vercel, which hosts this site. The content of the forms goes through its servers in Frankfurt, Germany, to
            reach us. The site has no database and keeps no copy of it.
          </li>
        </ul>
        <p>
          The email that announces your request to the company may contain a link to reply to it. This link carries the
          request itself, encrypted: it can only be read on the reply page, opened with that link. It stops working three
          days after the ride.
        </p>
        <p>
          Your data may therefore be processed outside Switzerland, in Germany, in other countries of the European Union
          and in the United States. Google and Vercel state that they comply with the data protection framework agreed
          between Switzerland and the United States (Swiss-U.S. Data Privacy Framework). Resend’s contract includes the
          standard contractual clauses of the European Union, adapted to Swiss law. You can read{" "}
          <a href="https://policies.google.com/privacy?hl=en" {...ext}>Google’s policy</a>,{" "}
          <a href="https://vercel.com/legal/privacy-notice" {...ext}>Vercel’s</a> and{" "}
          <a href="https://resend.com/legal/privacy-policy" {...ext}>Resend’s</a>.
        </p>
        <p>Apart from these providers, we pass on your data only if the ride or the law requires it.</p>
      </>
    ),
  },
  {
    id: "logs",
    title: "Technical logs",
    body: (
      <>
        <p>
          As on any site, the host records technical information at each visit: IP address, date and time, page requested,
          type of browser. The address of a booking page opened from elsewhere on the site may contain the ride you have
          just entered and the name written on the name board. This information is used to run the site, fix faults and
          prevent abuse.
        </p>
        <p>
          To slow down repeated messages, the site also counts them by IP address and by email address. This counter is
          temporary and serves no other purpose.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    body: (
      <>
        <p>
          This site uses no analytics, no advertising and no tracking cookies. That is why no banner asks for your
          consent. The photos, the font and the map come from the site itself: when you read our pages, your browser does
          not contact any other service.
        </p>
        <p>So that you lose nothing when you change page, the site uses your browser’s session storage. It keeps:</p>
        <ul>
          <li>
            the booking you are preparing: ride, dates, times, passengers, wheelchairs, vehicle, luggage, flight or train
            numbers and the name on the name board;
          </li>
          <li>once it is sent, the summary of the request and its reference;</li>
          <li>
            the schedule you put together on the <Link href="/transport-sur-mesure">Weddings and events</Link> page;
          </li>
          <li>
            the name you write on the name board of the <Link href="/business-et-vip">Business and VIP</Link> page;
          </li>
          <li>the fact that the opening animation has been seen, so that it does not play again.</li>
        </ul>
        <p>
          Your name, email, phone number and message are never stored there. This storage stays on your device and is
          erased when you close the tab.
        </p>
      </>
    ),
  },
  {
    id: "links",
    title: "WhatsApp, Instagram and other links",
    body: (
      <p>
        The site contains links to WhatsApp, Instagram, Facebook and Google Maps. Nothing is sent to these services until
        you open the link. A WhatsApp message prepared on the site is passed to WhatsApp when you open it, with the ride,
        what you wrote in it and the contact details you gave. From then on, their own rules apply. If you prefer not to
        use WhatsApp, you can always call or email us.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <p>
        We keep your data for as long as it takes to organise the ride and follow it up, then for as long as the law
        requires, for example ten years for accounting records. It is then deleted. You can ask for it to be deleted
        sooner: we delete it, unless the law requires us to keep it.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>You can ask us:</p>
        <ul>
          <li>whether we process data about you, and which data;</li>
          <li>to correct data that is wrong;</li>
          <li>to delete your data or stop using it;</li>
          <li>to give you, in a common electronic format, the data you have entrusted to us.</li>
        </ul>
        <p>
          Write to <a href={mailHref}>{site.email}</a>. We may ask you to prove your identity, so that we do not hand your
          data to someone else.
        </p>
        <p>
          You can also contact the Federal Data Protection and Information Commissioner (FDPIC):{" "}
          <a href="https://www.edoeb.admin.ch/en" {...ext}>edoeb.admin.ch</a>.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: <p>If the way the site works changes, we update this page. The version published here is the one that applies.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      lang="en"
      title="Privacy policy"
      lead="Your data is used to organise your ride and to reply to you. Here is what we receive, where we store it and what you can ask for."
      updated={translated}
      sections={sections}
    />
  );
}
