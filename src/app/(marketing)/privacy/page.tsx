import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { serverEnv } from "@/lib/server-env";
import { SiteNav } from "@/components/landing/site-nav";
import "../landing.css";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What FoundrReach stores, what it sends to AI providers, and what it never does.",
};

const SECTIONS: { h: string; body: string[] }[] = [
  {
    h: "What we store",
    body: [
      "Your account email and sign-in, handled by Supabase Auth.",
      "Your profile: the resume you upload (in private storage), its extracted text, and the fields you confirm or edit.",
      "Your matches, email drafts and their versions, outreach statuses, notes, follow-up dates and activity history.",
      "A log of test emails sent to your own address: when, which draft and whether delivery succeeded.",
    ],
  },
  {
    h: "Who can see it",
    body: [
      "Only you. Every table holding your data is protected by row-level security tied to your account, and server code checks ownership again before any change.",
      "Founder records are shared with all users, and contain only information published on public pages, each with its source link.",
    ],
  },
  {
    h: "AI processing",
    body: [
      "If this deployment has an AI provider switched on, your resume text (with email addresses and phone numbers removed) and the profile facts used for a draft are sent to that provider when you ask for extraction or an AI draft. Settings shows which provider is active.",
      "With no AI provider, extraction is rule-based and emails come from the no-AI template writer; nothing leaves the server.",
    ],
  },
  {
    h: "What FoundrReach never does",
    body: [
      "It never emails founders for you. Test sends go only to the address you signed in with.",
      "It never guesses email addresses or invents facts about you or a founder.",
      "It never sells or shares your data.",
    ],
  },
  {
    h: "Removing your data",
    body: [
      "You can remove your uploaded resume file and its extracted text from your profile at any time. Self-serve account deletion is not built yet in this prototype; ask using the contact below and it will be done by hand.",
    ],
  },
];

export default async function PrivacyPage() {
  const user = await getUser();
  const contact = serverEnv.CONTACT_EMAIL;
  return (
    <div className="lp">
      <SiteNav signedIn={Boolean(user)} />
      <main className="lp-wrap lp-section lp-legal">
        <h1 className="lp-h2">Privacy</h1>
        <p className="lp-lede">FoundrReach is an early prototype. This page describes what the code in this deployment actually does.</p>
        {SECTIONS.map((s) => (
          <section key={s.h} className="lp-legal__section">
            <h2 className="lp-h3">{s.h}</h2>
            <ul>
              {s.body.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </section>
        ))}
        <section id="contact" className="lp-legal__section">
          <h2 className="lp-h3">Contact</h2>
          {contact ? (
            <p className="lp-body">
              Questions about your data or the founder catalog: <a href={`mailto:${contact}`}>{contact}</a>.
            </p>
          ) : (
            <p className="lp-body">No public contact address has been published for this deployment yet.</p>
          )}
        </section>
        <p className="lp-body">
          <Link href="/">Back to the home page</Link>
        </p>
      </main>
    </div>
  );
}
