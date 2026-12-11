import { getPostFeed } from "@/lib/posts";
import { CreatePostForm } from "@/components/forms/create-post-form";

export default async function DashboardPostsPage() {
  // Server Component: fetch once, pass down as props to the client island
  const posts = await getPostFeed();

  return (
    <section>
      <h1 className="text-3xl font-bold">Posts</h1>
      <p className="mt-2 text-slate-600">Create and manage your blog posts.</p>
      <div className="mt-6">
        <CreatePostForm posts={posts} />
      </div>
    </section>
  );
}
