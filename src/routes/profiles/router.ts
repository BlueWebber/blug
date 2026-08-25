import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
import Joi from 'joi';
import { authJwt, OnDenied } from '../../middleware/auth.ts';
import { validateJson } from '../../middleware/jsonValidator.ts';
import { prisma } from '../../db.ts';
import type { JwtPayload } from 'jsonwebtoken';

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

  console.log(userInDb);

  return res.render(pathJoin(html, 'index.pug'), {title: "My Profile", 
    profile: {
      username: userInDb.username, 
      email: userInDb.email, 
      bio: userInDb.bio
    }});
});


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
    let { bio }: ProfileType = res.locals.value;
    bio = bio.slice(0, 254);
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