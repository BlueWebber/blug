import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const staticFiles = pathJoin(__dirname, 'static');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const loginRouter = Router();
loginRouter.use('/static', expressStatic(staticFiles));
loginRouter.use('/js', expressStatic(js));
loginRouter.use('/css', expressStatic(css));

loginRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "Login"}));
});

export { loginRouter as default };