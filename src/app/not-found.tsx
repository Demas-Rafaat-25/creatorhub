import Link from "next/link";

export default function NotFound() {
  return (
    <section className="py-20 text-center">
      <p className="text-6xl font-bold text-slate-300">404</p>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-slate-600">
        Sorry, we couldn&apos;t find what you were looking for.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded bg-brand-500 px-5 py-2 text-brand-foreground hover:bg-brand-600"
      >
        Back to CreatorHub
      </Link>
    </section>
  );
}
