import Link from "next/link";

const posts: { slug: string; title: string }[] = [
  { slug: "first-post", title: "My First Post" },
  { slug: "second-post", title: "Second Post" },
];

export default function BlogIndexPage() {
  return (
    <section>
      <h1 className="text-3xl font-bold">Blog</h1>
      <ul className="mt-4 space-y-2">
        {posts.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/blog/${p.slug}`}
              className="text-blue-600 hover:underline"
            >
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
