import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const staticFiles = pathJoin(__dirname, 'static');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const postsRouter = Router();
postsRouter.use('/static', expressStatic(staticFiles));
postsRouter.use('/js', expressStatic(js));
postsRouter.use('/css', expressStatic(css));

postsRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "Posts"}));
});

export { postsRouter as default };