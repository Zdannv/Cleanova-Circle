import prisma from "../../../lib/prisma";
import CommentsModeration, { type CommentRow } from "./CommentsModeration";

export const dynamic = "force-dynamic";

export default async function AdminCommentsPage() {
  const comments = await prisma.comment.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      User: { select: { name: true, avatar: true, email: true, phone: true } },
      Video: { select: { id: true, title: true } },
      _count: { select: { other_Comment: true } },
    },
  });

  const rows: CommentRow[] = comments.map((c) => ({
    id: c.id,
    content: c.content,
    createdAt: c.createdAt.toISOString(),
    isReply: !!c.parentId,
    replies: c._count.other_Comment,
    author: c.User.name,
    avatar: c.User.avatar,
    contact: c.User.email ?? c.User.phone ?? "",
    videoId: c.Video.id,
    videoTitle: c.Video.title,
  }));

  return <CommentsModeration comments={rows} />;
}
