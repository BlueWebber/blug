import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const staticFiles = pathJoin(__dirname, 'static');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const registerRouter = Router();
registerRouter.use('/static', expressStatic(staticFiles));
registerRouter.use('/js', expressStatic(js));
registerRouter.use('/css', expressStatic(css));

registerRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "Register"}));
});

export { registerRouter as default };