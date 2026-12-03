import { Suspense } from "react";
import { connection } from "next/server";
import { BookPickerSkeleton } from "@/components/book-picker";
import { Home } from "@/components/home";
import { HomeHero } from "@/components/home-hero";
import { HomeInfo } from "@/components/home-info";
import { getSession } from "@/lib/auth/session";
import { getCachedCatalog } from "@/lib/catalog";
import type { CatalogBook } from "@/lib/schemas";
import { getProfile } from "@/lib/user/queries";

// Needs the live database and the visitor's session, so it renders at request time (the catalog itself
// is cached for a few minutes). The hero and footer still ship in the instant static shell.
async function HomeLoader({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection();
  const { book } = await searchParams;
  // Same rule as the header: if auth is misconfigured or down, treat the visitor as signed out
  // rather than failing the whole home page.
  const session = await getSession().catch((err) => {
    console.error("[home] session lookup failed", err);
    return null;
  });

  // If the catalog can't be loaded, show an in-page "try again" instead of crashing the whole route.
  let books: CatalogBook[] = [];
  let catalogError = false;
  try {
    books = await getCachedCatalog();
  } catch (err) {
    console.error("[home] catalog failed to load", err);
    catalogError = true;
  }

  const profile = session ? await getProfile(session.user.id) : null;
  const requested = Number(Array.isArray(book) ? book[0] : book);
  return (
    <Home
      books={books}
      profile={profile}
      initialBookId={Number.isInteger(requested) ? requested : null}
      hero={<HomeHero />}
      intro={<HomeInfo />}
      catalogError={catalogError}
    />
  );
}

export default function Page(props: PageProps<"/">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4">
      <Suspense
        fallback={
          <>
            <HomeHero />
            <div className="mx-auto w-full max-w-5xl">
              <BookPickerSkeleton />
            </div>
          </>
        }
      >
        <HomeLoader searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
