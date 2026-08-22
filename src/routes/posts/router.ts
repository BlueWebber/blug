/*
type reaction = {
  emoji: string;
  count: number;
  isOwn?: boolean;
};

type Post = {
  title: string;
  excerpt: string;
  body: string;
  imgUrl: string;
  imgAlt: string;
  commentCount: number;
  id: string;
  reactions?: reaction[];
};

const postExample: Post = {
    title: "lorem ipsum lorem ipsum lorem ipsum",
    excerpt: "lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum",
    body: "<h2>lorem ipsum</h2> <p>lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsumlorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum </p> <p>lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum lorem ipsum</p>",
    imgUrl: "/public/sapphire.png",
    imgAlt: "hello hello",
    id: "123",
    commentCount: 1,
    reactions: [
      {emoji: "💗", count: 1},
      {emoji: "😀", count: 1, isOwn: true}
    ]
  };

let posts: Post[] = [];

for (let i = 0; i <= 9; i++) {
  const post = {...postExample};
  post.id = i.toString();
  posts.push(post);
}
*/
import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import Joi from 'joi';
import { join as pathJoin } from 'path';
import { prisma } from '../../db.ts';
import { authJwt, OnDenied, getJwt } from '../../middleware/auth.ts';
import { validateJson } from '../../middleware/jsonValidator.ts';
import type { JwtPayload } from 'jsonwebtoken';

const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const postsRouter = Router();
postsRouter.use('/js', expressStatic(js));
postsRouter.use('/css', expressStatic(css));

postsRouter.get('/', getJwt, async (req, res) => {
  const posts = await prisma.post.findMany({include: {reactions: true}});

  if (res.locals.jwtPayload) {
    const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
    const userReactions = await prisma.userReactions.findMany({
      where: {
        userId: userId,
      }
    })

    if (userReactions.length) {
      for (const post of posts) {
        for (const reaction of post.reactions) {
          if (userReactions.find(userReaction => userReaction.reactionId === reaction.id)) {
            // @ts-ignore
            reaction.isOwn = true;
          }
        }
      }
    }
  }

  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "Posts", posts, loggedOut: !Boolean(res.locals.jwtPayload)}));
});

postsRouter.get('/:postId', getJwt, async (req, res) => {
  const postId = req.params['postId'] as string;
  const postInDb = await prisma.post.findUnique({where: {id: postId}, include: {reactions: true}});
  if (!postInDb) {
    return res.redirect("/not-found");
  }

  if (postId && postId === postInDb.id) {
    if (res.locals.jwtPayload) {
    const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
    const userReactions = await prisma.userReactions.findMany({
      where: {
        userId: userId,
      }
    })

    if (userReactions.length) {
      for (const reaction of postInDb.reactions) {
        if (userReactions.find(userReaction => userReaction.reactionId === reaction.id)) {
          // @ts-ignore
          reaction.isOwn = true;
        }
      }
    }
  }
    return res.send(renderFile(pathJoin(html, 'post.pug'), {title: postInDb.title, post: postInDb}));
  }
})

type ReactionType = {
  emoji: string
}

const reactionSchema = Joi.object<ReactionType>({
  emoji: Joi.string()
    .pattern(/^\p{Extended_Pictographic}$/u) 
    .pattern(/^\p{Extended_Pictographic}(?:\u200D\p{Extended_Pictographic})*$/u)
    .required()
})

postsRouter.post("/reaction/:postId", 
  authJwt(OnDenied.Redirect, {}, "/login"), 
  validateJson(reactionSchema, 400), 
  async (req, res) => {
    const userId = (res.locals.jwtPayload as JwtPayload).sub as string;
    const postId = req.params['postId'] as string;
    const { emoji } = res.locals.value
    const postInDb = await prisma.post.findUnique({where: {id: postId}, include: {reactions: true}});

    if (!postInDb) {
      return res.status(404).json({message: "Post Not Found"});
    }

    const userReactions = await prisma.userReactions.findMany({
      where: {
        reaction: {
          postId,
          emoji
        }
      },
      include: {
        reaction: {
          select: {
            count: true,
            postId: true,
            emoji: true
          }
        }
      }
    });

    try {

      if (userReactions && userReactions.length !== 0) {
        // reactions exists
        const firstReaction = userReactions[0]!;
        if (userReactions.find(i => i.userId === userId)) {
          if (userReactions.length === 1) {

            await prisma.reaction.delete({
              where: {
                id: firstReaction.reactionId
              },
            })

          } else {

            await prisma.userReactions.delete({
              where: {
                id: firstReaction.reactionId
              }
            });
            await prisma.reaction.update({
              where: {
                id: firstReaction.reactionId
              },
              data: {
                count: firstReaction.reaction.count - 1
              }
            })

          }
        } else {
          
          await prisma.userReactions.create({
            data: {
              userId,
              reactionId: firstReaction.reactionId
            }
          })
          await prisma.reaction.update({
            where: {
              id: firstReaction.reactionId
            },
            data: {
              count: firstReaction.reaction.count + 1
            }
          })

        }
      } else {

        const newReaction = await prisma.reaction.create({
          data: {
            postId,
            emoji,
          }
        });
        await prisma.userReactions.create({
          data: {
            userId,
            reactionId: newReaction.id
          }
        });
      }
    } catch {
      return res.status(400).json({message: "Bad Request"});
    }
    return res.status(204).end();
  })

export { postsRouter as default };