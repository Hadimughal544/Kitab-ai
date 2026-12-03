import type { Metadata } from "next";
import { StaticPage } from "@/components/site/static-page";

export const metadata: Metadata = { title: "About", alternates: { canonical: "/about" } };

export default function AboutPage() {
  return (
    <StaticPage title="About Kitab AI" intro="A study helper that answers from your own textbook instead of the internet.">
      <section>
        <h2>Why it exists</h2>
        <p>
          Students can&apos;t always get help with their textbook outside school hours, and tuition is expensive. General chatbots answer from the
          internet, so their answers often don&apos;t match what your board&apos;s book, or your examiner, expects.
        </p>
      </section>
      <section>
        <h2>How it works</h2>
        <p>
          Each book is split into small passages and indexed. When you ask a question, Kitab AI finds the passages from <em>that book only</em> that
          best match it, and asks an AI model to answer using just those passages. Every answer shows the chapter and page it came from, and you can
          open the original text.
        </p>
      </section>
      <section>
        <h2>What it won&apos;t do</h2>
        <ul>
          <li>It won&apos;t invent an answer. If your book doesn&apos;t cover the question, it says so.</li>
          <li>If you turn on general answers, it can answer from general knowledge, and it labels those clearly as not from your textbook.</li>
          <li>It can still make mistakes. Check important answers with your teacher or the textbook itself.</li>
        </ul>
      </section>
      <section>
        <h2>Books</h2>
        <p>
          Books are added by hand, so not every board and class is available yet. If yours is missing, request it from the home page. The most
          requested books are added first.
        </p>
      </section>
    </StaticPage>
  );
}
