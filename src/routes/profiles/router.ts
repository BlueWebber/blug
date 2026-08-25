import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
import Joi from 'joi';
import argon2 from "argon2";
import { authJwt, OnDenied } from '../../middleware/auth.ts';
import { validateJson } from '../../middleware/jsonValidator.ts';
import { prisma, enums } from '../../db.ts';
import type { JwtPayload } from 'jsonwebtoken';
import { createToken } from '../../utils/jwt.ts';
import config from '../../express.config.ts';

const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const css = pathJoin(__dirname, 'css');
const js = pathJoin(__dirname, 'js');


const profilesRouter = Router();
profilesRouter.use('/css', expressStatic(css));
profilesRouter.use('/js', expressStatic(js));

profilesRouter.get('/me', authJwt(OnDenied.Redirect, {}, "/profiles/login"), async (req, res) => {
  const userId = (res.locals.jwtPayload as JwtPayload).sub;
  const userInDb = await prisma.user.findUnique({
    where: {
      id: userId!
    }
  }) 

  if (!userInDb) {
    return res.redirect("/404");
  }

  return res.render(pathJoin(html, 'index.pug'), {title: "My Profile", 
    profile: {
      username: userInDb.username, 
      email: userInDb.email, 
      bio: userInDb.bio
    }});
});

type UserType = {
  username: string;
  password: string;
  email: string;
}

const userSchema = Joi.object<UserType>({
  username: Joi.string().min(8).max(30),
  password: Joi.string().min(8).max(128),
  email: Joi.string().email().min(6).max(254),
})

profilesRouter.post('/register', 
  validateJson(userSchema, 400),
  async (req, res) => {
    const { username, password, email }: UserType = res.locals.value;
    const usernameInDb = await prisma.user.findUnique({
      where: {
        username
      }
    })
    if (usernameInDb) {
      return res.status(400).json({message: "Username already used"});
    }

    const emailInDb = await prisma.user.findUnique({
      where: {
        email
      }
    })
    if (emailInDb) {
      return res.status(400).json({message: "Email already used"})
    }

    const passwordhash = await argon2.hash(password);

    const user = await prisma.user.create({
        data: {
            username,
            passwordhash,
            email,
            state: enums.UserState.NEUTRAL,
            role: enums.Role.USER,
         },
    });

    res.cookie(config.authCookieName, createToken(user.id, user.role, config.authDuration));
    return res.redirect("/");
  }
) 

profilesRouter.get("/logout", 
  authJwt(OnDenied.Redirect, {}, "/profiles/login"), 
  (req, res) => {
    res.cookie(config.authCookieName, '');
    res.redirect('/');
})

type ProfileType = {
  bio: string
}

const profileSchema = Joi.object<ProfileType>({
  bio: Joi.string().max(255)
})


profilesRouter.post('/me/edit', 
  authJwt(OnDenied.Redirect, {}, "/profiles/login"), 
  validateJson(profileSchema, 400), 
  async (req, res) => {
    const { bio }: ProfileType = res.locals.value;
    const userId = (res.locals.jwtPayload as JwtPayload).sub;
    await prisma.user.update({
      where: {
        id: userId!
      },
      data: {
        bio
      }
    });
    return res.status(200).json({profile: {bio}});
  }
)

export { profilesRouter as default };