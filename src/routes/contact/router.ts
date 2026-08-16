import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const staticFiles = pathJoin(__dirname, 'static');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const contactRouter = Router();
contactRouter.use('/static', expressStatic(staticFiles));
contactRouter.use('/js', expressStatic(js));
contactRouter.use('/css', expressStatic(css));

contactRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "Contact"}));
});

export { contactRouter as default };