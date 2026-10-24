import { notFound } from "next/navigation";
import CommunityThreadDetail from "@/components/CommunityThreadDetail";
import { getClubBySlug } from "@/lib/data";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

async function getThread(slug, threadId) {
  const community = await getClubBySlug(slug);
  const thread = community?.threads?.find((item) => String(item._id) === String(threadId));
  return community && thread ? { community, thread } : null;
}

export async function generateMetadata({ params }) {
  const { slug, threadId } = await params;
  const data = await getThread(slug, threadId);
  if (!data) return { title: "Discussion not found", robots: { index: false, follow: true } };
  const { community, thread } = data;
  const description = (thread.body || thread.title || "Join this community discussion on YouToo.").replace(/\s+/g, " ").slice(0, 155);
  const substantive = `${thread.title || ""} ${thread.body || ""}`.trim().split(/\s+/).filter(Boolean).length >= 20;
  return {
    title: `${thread.title || "Community discussion"} | ${community.name} | YouToo`,
    description,
    alternates: { canonical: `/communities/${community.slug}/${thread._id}` },
    robots: { index: substantive, follow: true },
    openGraph: { type: "article", title: thread.title || "Community discussion", description, url: `${SITE_URL}/communities/${community.slug}/${thread._id}`, publishedTime: thread.createdAt ? new Date(thread.createdAt).toISOString() : undefined, authors: thread.authorHandle ? [`${SITE_URL}/u/${thread.authorHandle}`] : undefined },
  };
}

export default async function CommunityThreadPage({ params }) {
  const { slug, threadId } = await params;
  const data = await getThread(slug, threadId);
  if (!data) notFound();
  const { community, thread } = data;
  const schema = {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    headline: thread.title || "Community discussion",
    text: thread.body || thread.title || "",
    datePublished: thread.createdAt ? new Date(thread.createdAt).toISOString() : undefined,
    author: { "@type": "Person", name: thread.author || thread.authorHandle || "YouToo member" },
    url: `${SITE_URL}/communities/${community.slug}/${thread._id}`,
    isPartOf: { "@type": "DiscussionForum", name: community.name, url: `${SITE_URL}/communities/${community.slug}` },
    commentCount: thread.replies?.length || 0,
    comment: (thread.replies || []).filter((reply) => !reply.parentId || !(thread.replies || []).some((parent) => String(parent._id) === String(reply.parentId))).map((reply) => toComment(reply, thread.replies || [])),
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <CommunityThreadDetail community={community} initialThread={thread} />
  </>;
}

function toComment(reply, allReplies, depth = 0) {
  if (depth > 5) return undefined;
  return {
    "@type": "Comment",
    text: reply.body || "",
    datePublished: reply.at ? new Date(reply.at).toISOString() : undefined,
    author: { "@type": "Person", name: reply.author || reply.authorHandle || "YouToo member" },
    comment: allReplies.filter((child) => String(child.parentId) === String(reply._id)).map((child) => toComment(child, allReplies, depth + 1)),
  };
}
