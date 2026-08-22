import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
import Joi from "joi";
import argon2 from "argon2";
import { prisma, enums } from "../../db.ts";
import { mdToHtml, mdToPlaintext } from '../../utils/markdown.ts';
import  { createToken } from "../../utils/jwt.ts";
import { validateJson } from '../../middleware/jsonValidator.ts';
import { authJwt, OnDenied } from '../../middleware/auth.ts';
import config from "../../express.config.ts";

const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const adminRouter = Router();
adminRouter.use('/js', expressStatic(js));
adminRouter.use('/css', expressStatic(css));

adminRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'login.pug'), {title: "Admin Login"}));
});

type UserType = {
  username: string;
  password: string;
}

const userSchema = Joi.object<UserType>({
  username: Joi.string().max(30).required(),
  password: Joi.string().max(100).required(),
});

adminRouter.post('/login', validateJson(userSchema, 401), async (req, res) => {
  const errMessage = "Incorrect Username or Password";

  const {username, password}: UserType = res.locals.value;
  const user = await prisma.user.findUnique({ where: {username: username}});

  if (user && await argon2.verify(user.passwordhash, password)) {
    res.cookie(config.authCookieName, createToken(user.id, user.role, config.authDuration));
    return res.status(204).end();
  } 

  await argon2.verify("$argon2id$v=19$m=65536,p=4,t=3$ERDmVH4yGnJRvwKQEDKN/A$D5ZUiNpgwc/ABRLvcZxUU6C/ukVr/OSYJXE/hinjKGM", "hello");
  return res.status(401).json({message: errMessage});
 
});

adminRouter.get('/panel', authJwt(OnDenied.Redirect, {audience: enums.Role.ADMIN}, "/admin"), (req, res) => {
  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "Admin Panel"}));
});

type PostType = {
  title: string;
  body: string;
  thumbnailUrl: string;
}

const postSchema = Joi.object<PostType>({
  title: Joi.string().max(255).required(),
  body: Joi.string().max(255).required(),
  thumbnailUrl: Joi.string().max(255).required().label("thumbnail URL")
})


adminRouter.post('/post', 
  authJwt(OnDenied.Redirect, {audience: enums.Role.ADMIN}, "/admin"), 
  validateJson(postSchema, 400), 
  async (req, res) => {
    const { title, body, thumbnailUrl }: PostType = res.locals.value;
    const htmlBody = mdToHtml(body);
    const plainBody = mdToPlaintext(body);
    const excerpt = plainBody.slice(0, 255);

    const post = await prisma.post.create({
      data: {
        title,
        body: htmlBody,
        excerpt,
        thumbnailUrl
      }
    });

    return res.status(200).json({
      post
    });
  }
)

adminRouter.put("/post/:postId",  
  authJwt(OnDenied.Redirect, {audience: enums.Role.ADMIN}, "/admin"), 
  validateJson(postSchema, 400), 
  async (req, res) => {
    const { title, body, thumbnailUrl }: PostType = res.locals.value;
    const postId = req.params['postId'] as string;
    const htmlBody = mdToHtml(body);
    const plainBody = mdToPlaintext(body);
    const excerpt = plainBody.slice(0, 255);

    const postInDb = await prisma.post.findUnique({
      where: {
        id: postId
      }
    });

    if (!postInDb) {
      return res.status(404).json({message: "Post Not Found"});
    }

    const editedPost = await prisma.post.update({
      where: {
        id: postId
      },
      data: {
        title,
        body: htmlBody,
        excerpt,
        thumbnailUrl
      }
    });

    return res.status(200).json({
      editedPost
    });
  }
)

adminRouter.delete("/post/:postId", 
  authJwt(OnDenied.Redirect, {audience: enums.Role.ADMIN}, "/admin"), 
  async (req, res) => {
  const postId = req.params['postId'] as string;
  const postInDb = await prisma.post.findUnique({
      where: {
        id: postId
      }
    });

  if (!postInDb) {
    return res.status(404).json({message: "Post Not Found"});
  }

  await prisma.post.delete({
    where: {
      id: postId
    }
  });

  return res.status(204).end();
})

export { adminRouter as default };