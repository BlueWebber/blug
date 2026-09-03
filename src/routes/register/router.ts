import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const registerRouter = Router();
registerRouter.use('/js', expressStatic(js));
registerRouter.use('/css', expressStatic(css));

registerRouter.get('/', (req, res) => {
  if (res.locals.jwtPayload) {
    return res.redirect('/');
  }
  return res.render(pathJoin(html, 'index.pug'), {title: "Register"});
});

export { registerRouter as default };