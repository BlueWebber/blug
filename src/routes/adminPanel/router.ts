import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
import Joi from "joi";
import { prisma, enums } from "../../db.ts";
import { validateJson } from '../../middleware/jsonValidator.ts';
import { authJwt, OnDenied } from '../../middleware/auth.ts';
import argon2 from "argon2";
import  { createToken } from "../../utils/jwt.ts";
import config from "../../express.config.ts";

const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const staticFiles = pathJoin(__dirname, 'static');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const adminRouter = Router();
adminRouter.use('/js', expressStatic(js));
adminRouter.use('/css', expressStatic(css));

adminRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'login.pug'), {title: "Admin Login"}));
});

const userSchema = Joi.object({
  username: Joi.string().max(30).required(),
  password: Joi.string().max(100).required(),
});

adminRouter.post('/login', validateJson(userSchema), async (req, res) => {
  if (res.locals.error) {
    return res.status(401).json({message: res.locals.error});
  }

  const errMessage = "Incorrect Username or Password";

  const {username, password}: {username: string, password: string} = res.locals.value;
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

export { adminRouter as default };