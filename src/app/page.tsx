import Link from "next/link";

export default function HomePage() {
  return (
    <section className="py-16 text-center">
      <h1 className="text-4xl font-bold">Welcome to CreatorHub</h1>
      <p className="mt-4 text-slate-600">
        Write, manage, and publish your content in one place.
      </p>
      <Link
        href="/blog"
        className="mt-8 inline-block rounded bg-slate-900 px-5 py-2 text-white"
      >
        Read the blog
      </Link>
    </section>
  );
}
