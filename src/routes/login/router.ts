import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
import { getJwt } from '../../middleware/auth.ts';

const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const loginRouter = Router();
loginRouter.use('/js', expressStatic(js));
loginRouter.use('/css', expressStatic(css));

loginRouter.get('/', getJwt, (req, res) => {
  if (res.locals.jwtPayload) {
    return res.redirect('/');
  }
  return res.render(pathJoin(html, 'index.pug'), {title: "Login"});
});

export { loginRouter as default };