import { static as expressStatic, Router } from "express";
import Joi from "joi";
import { join as pathJoin } from "path";
import { prisma, enums } from "../../db.ts";
import { authJwt, OnDenied } from "../../middleware/auth.ts";
import { validateJson } from "../../middleware/jsonValidator.ts";
import { htmlToMd } from "../../utils/markdown.ts";
import type { JwtPayload } from "jsonwebtoken";
import type { CommentSelect } from "../../generated/prisma/models.ts";
import type { Comment } from "../../generated/prisma/client.ts";

const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, "html");
const js = pathJoin(__dirname, "js");
const css = pathJoin(__dirname, "css");

const postsRouter = Router();
postsRouter.use("/js", expressStatic(js));
postsRouter.use("/css", expressStatic(css));

postsRouter.get("/", async (req, res) => {
  const posts = await prisma.post.findMany({ include: { reactions: true } });

  if (res.locals.jwtPayload) {
    const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
    const userReactions = await prisma.userReactions.findMany({
      where: {
        userId: userId,
      },
    });

    if (userReactions.length) {
      for (const post of posts) {
        for (const reaction of post.reactions) {
          if (
            userReactions.find(
              (userReaction) => userReaction.reactionId === reaction.id,
            )
          ) {
            // @ts-expect-error type modification
            reaction.isOwn = true;
          }
        }
      }
    }
  }

  return res.render(pathJoin(html, "index.pug"), {
    title: "Posts",
    posts,
    loggedOut: !res.locals.jwtPayload,
  });
});

postsRouter.get(
  "/all",
  authJwt(OnDenied.Json, { audience: enums.Role.ADMIN }, "/admin"),
  async (req, res) => {
    const posts = await prisma.post.findMany();
    posts.forEach((post) => (post.body = htmlToMd(post.body)));
    return res.status(200).json({ posts });
  },
);

postsRouter.get("/:postId", async (req, res) => {
  const postId = req.params["postId"] as string;
  const commentId = req.query["commentId"] as string | null;

  if (commentId && postId !== commentId) {
    const commentsInDb = await prisma.comment.findFirst({
      where: {
        id: commentId,
      },
    });

    if (!commentsInDb) {
      return res.redirect("/not-found");
    }
  }

  const postInDb = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      reactions: true,
    },
  });

  if (!postInDb) {
    return res.redirect("/not-found");
  }

  if (postId && postId === postInDb.id) {
    if (res.locals.jwtPayload) {
      const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
      const userReactions = await prisma.userReactions.findMany({
        where: {
          userId: userId,
        },
      });

      if (userReactions.length) {
        for (const reaction of postInDb.reactions) {
          if (
            userReactions.find(
              (userReaction) => userReaction.reactionId === reaction.id,
            )
          ) {
            // @ts-expect-error type modification
            reaction.isOwn = true;
          }
        }
      }
    }
    return res.render(pathJoin(html, "post.pug"), {
      title: postInDb.title,
      post: postInDb,
      commentId,
    });
  }
});

type ReactionType = {
  emoji: string;
};

const reactionSchema = Joi.object<ReactionType>({
  emoji: Joi.string()
    .pattern(/^\p{Extended_Pictographic}$/u)
    .pattern(/^\p{Extended_Pictographic}(?:\u200D\p{Extended_Pictographic})*$/u)
    .required(),
});

postsRouter.post(
  "/reaction/:postId",
  authJwt(OnDenied.Redirect, {}, "/login"),
  validateJson(reactionSchema, 400),
  async (req, res) => {
    const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
    const postId = req.params["postId"] as string;
    const { emoji } = res.locals.value;
    const postInDb = await prisma.post.findUnique({
      where: { id: postId },
      include: { reactions: true },
    });

    if (!postInDb) {
      return res.status(404).json({ message: "Post Not Found" });
    }

    const userReactions = await prisma.userReactions.findMany({
      where: {
        reaction: {
          postId,
          emoji,
        },
      },
      include: {
        reaction: {
          select: {
            count: true,
            postId: true,
            emoji: true,
          },
        },
      },
    });

    try {
      if (userReactions && userReactions.length !== 0) {
        // reactions exists
        const firstReaction = userReactions[0]!;
        if (userReactions.find((i) => i.userId === userId)) {
          if (userReactions.length === 1) {
            await prisma.reaction.delete({
              where: {
                id: firstReaction.reactionId,
              },
            });
          } else {
            await prisma.userReactions.delete({
              where: {
                id: firstReaction.reactionId,
              },
            });
            await prisma.reaction.update({
              where: {
                id: firstReaction.reactionId,
              },
              data: {
                count: firstReaction.reaction.count - 1,
              },
            });
          }
        } else {
          await prisma.userReactions.create({
            data: {
              userId,
              reactionId: firstReaction.reactionId,
            },
          });
          await prisma.reaction.update({
            where: {
              id: firstReaction.reactionId,
            },
            data: {
              count: firstReaction.reaction.count + 1,
            },
          });
        }
      } else {
        const newReaction = await prisma.reaction.create({
          data: {
            postId,
            emoji,
          },
        });
        await prisma.userReactions.create({
          data: {
            userId,
            reactionId: newReaction.id,
          },
        });
      }
    } catch {
      return res.status(400).json({ message: "Bad Request" });
    }
    return res.status(204).end();
  },
);

type CommentEditType = {
  body: string;
};

type CommentType = CommentEditType & {
  parentCommentId?: string;
};

const commentSchema = Joi.object<CommentType>({
  body: Joi.string().min(5).max(5000).required(),
  parentCommentId: Joi.string().length(36),
});

const commentEditSchema = Joi.object<CommentEditType>({
  body: Joi.string().min(5).max(5000).required(),
});

const commentSelects = {
  id: true,
  userId: true,
  username: true,
  body: true,
  createdAt: true,
} as CommentSelect;

postsRouter.get("/comments/:postId{/:commentId}", async (req, res) => {
  const postId = req.params["postId"] as string;
  const commentId = req.params["commentId"];
  const postInDb = await prisma.post.findUnique({ where: { id: postId } });
  const commentInDb = commentId
    ? await prisma.comment.findUnique({ where: { id: commentId as string } })
    : null;

  if (!postInDb) {
    return res.status(404).json({ message: "Post Not Found" });
  }

  if (commentId && !commentInDb) {
    return res.status(404).json({ message: "Comment Not Found" });
  }

  // fix this
  const commentIncludes = {
    ...commentSelects,
    comments: {
      select: {
        ...commentSelects,
        comments: {
          select: commentSelects,
        },
      },
    },
  };

  const comments: Comment[] = [];

  if (commentInDb) {
    const commentsInDb = await prisma.comment.findMany({
      where: {
        parentPostId: postId,
        parentCommentId: commentInDb.id,
      },
      select: commentIncludes,
    });

    comments.push(...commentsInDb);
  } else {
    comments.push(
      ...(await prisma.comment.findMany({
        where: {
          parentPostId: postId,
          parentCommentId: null,
        },
        select: commentIncludes,
      })),
    );
  }

  if (!comments[0]) {
    return res.status(404).json({ message: "No Comments" });
  }

  return res.status(200).json({ comments });
});

postsRouter.post(
  "/:postId/comment",
  authJwt(OnDenied.Redirect, {}, "/login"),
  validateJson(commentSchema, 400),
  async (req, res) => {
    const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
    const postId = req.params["postId"] as string;
    const { body, parentCommentId } = res.locals.value;
    const commentInDb = parentCommentId
      ? await prisma.comment.findUnique({ where: { id: parentCommentId } })
      : null;
    const userInDb = await prisma.user.findUnique({ where: { id: userId } });
    const postInDb = await prisma.post.findUnique({ where: { id: postId } });

    if (!postInDb) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (parentCommentId && !commentInDb) {
      return res.status(404).json({ message: "Parent Comment not found" });
    }

    const comment = await prisma.comment.create({
      data: {
        userId,
        username: userInDb!.username,
        parentCommentId: commentInDb?.id || null,
        body: body!,
        parentPostId: postInDb.id,
      },
      select: commentSelects,
    });

    await prisma.post.update({
      where: {
        id: postInDb.id,
      },
      data: {
        commentCount: postInDb.commentCount + 1,
      },
    });

    return res.status(200).json({ comment });
  },
);

postsRouter.put(
  "/:postId/comment/:commentId",
  authJwt(OnDenied.Redirect, {}, "/login"),
  validateJson(commentEditSchema, 400),
  async (req, res) => {
    const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
    const postId = req.params["postId"] as string;
    const commentId = req.params["commentId"] as string;
    const { body } = res.locals.value;

    const commentInDb = await prisma.comment.findUnique({
      where: { id: commentId, parentPostId: postId, userId },
    });

    if (!commentInDb) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comment = await prisma.comment.update({
      where: {
        id: commentId,
      },
      data: {
        body,
      },
      select: commentSelects,
    });

    return res.status(200).json({ comment });
  },
);

postsRouter.delete(
  "/:postId/comment/:commentId",
  authJwt(OnDenied.Redirect, {}, "/login"),
  async (req, res) => {
    const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
    const postId = req.params["postId"] as string;
    const commentId = req.params["commentId"] as string;

    const commentInDb = await prisma.comment.findUnique({
      where: { id: commentId, parentPostId: postId, userId },
    });
    const postInDb = await prisma.post.findUnique({ where: { id: postId } });

    if (!postInDb) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (!commentInDb) {
      return res.status(404).json({ message: "Post not found" });
    }

    await prisma.comment.delete({
      where: {
        id: commentId,
      },
    });

    await prisma.post.update({
      where: {
        id: postInDb.id,
      },
      data: {
        commentCount: postInDb.commentCount - 1,
      },
    });

    return res.status(204).end();
  },
);

export { postsRouter as default };
