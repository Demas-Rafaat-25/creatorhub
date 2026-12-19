import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HeroImage } from "@/components/hero-image";
import { getPostBySlug, getPostFeed } from "@/lib/posts";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

// Known slugs are prerendered at build time (metadata ends up in the static <head>)
export async function generateStaticParams() {
  const posts = await getPostFeed();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params; // Next.js 15/16: params is a Promise
  const post = await getPostBySlug(slug);

  if (!post) return { title: "Post Not Found" };

  // Open Graph crawlers need fully qualified URLs, never relative paths
  const postUrl = `${baseUrl}/blog/${post.slug}`;
  const ogImageUrl = `${baseUrl}${post.coverImage}`;

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: postUrl,
      publishedTime: new Date(post.date).toISOString(),
      images: [
        {
          url: ogImageUrl, // Absolute URL required
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [ogImageUrl],
    },
    alternates: {
      canonical: postUrl,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();

  return (
    <article>
      {/* The only priority image on this page: it is the LCP element */}
      <HeroImage src={post.coverImage} alt={post.title} priority />

      <h1 className="mt-6 text-3xl font-bold">{post.title}</h1>
      <p className="mt-2 text-sm text-slate-500">
        {post.author} · {post.date}
      </p>
      <p className="mt-6 text-slate-700">{post.content}</p>
      <p className="mt-8 text-xs text-slate-400">Viewing Article: {slug}</p>
    </article>
  );
}
