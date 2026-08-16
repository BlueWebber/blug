import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const staticFiles = pathJoin(__dirname, 'static');
const js = pathJoin(__dirname, 'js');
const css = pathJoin(__dirname, 'css');


const adminRouter = Router();
adminRouter.use('/static', expressStatic(staticFiles));
adminRouter.use('/js', expressStatic(js));
adminRouter.use('/css', expressStatic(css));

adminRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "Contact"}));
});

export { adminRouter as default };