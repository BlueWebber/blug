import {renderFile} from 'pug';
import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const css = pathJoin(__dirname, 'css');


const aboutRouter = Router();
aboutRouter.use('/css', expressStatic(css));

aboutRouter.get('/', (req, res) => {
  return res.send(renderFile(pathJoin(html, 'index.pug'), {title: "About"}));
});

export { aboutRouter as default };