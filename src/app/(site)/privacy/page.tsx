import type { Metadata } from "next";
import { StaticPage } from "@/components/site/static-page";

export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy" intro="What Kitab AI stores, and what it doesn't." updated="2 December 2026">
      <section>
        <h2>If you don&apos;t sign in</h2>
        <ul>
          <li>Your questions are logged without your name, to see how the service is used (the question, whether it was answered, and which AI model replied).</li>
          <li>To apply a daily question limit, your IP address is turned into a salted hash. The IP address itself is not stored.</li>
          <li>Your answer style and language choices are kept in your own browser.</li>
        </ul>
      </section>
      <section>
        <h2>If you create an account</h2>
        <ul>
          <li>We store your name, email address, and either a hashed password or your Google sign-in identity.</li>
          <li>We store your study preferences, the questions you ask and the answers you receive (your history), and anything you save.</li>
          <li>You can delete your account at any time from your account page. That removes your profile, history and saved answers.</li>
        </ul>
      </section>
      <section>
        <h2>What AI providers receive</h2>
        <p>
          To answer a question, the question and the relevant textbook passages are sent to an AI provider (Google Gemini, with Groq and Mistral as
          backups). Your name, email and account details are never sent to them. Free-tier AI services may use submitted text to improve their
          products, so please don&apos;t type personal information into your questions.
        </p>
      </section>
      <section>
        <h2>Services we rely on</h2>
        <p>The site is hosted on Vercel, its database is on Neon, and sign-in with Google uses Google&apos;s identity service. Each handles data under its own policy.</p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>We use a single sign-in cookie, only if you sign in. There are no advertising or tracking cookies.</p>
      </section>
    </StaticPage>
  );
}
