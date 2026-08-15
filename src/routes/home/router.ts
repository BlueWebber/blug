import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const staticFiles = pathJoin(__dirname, 'static');


const homeRouter = Router();
homeRouter.use('/static', expressStatic(staticFiles));

homeRouter.get('/', (req, res) => {
  return res.sendFile(pathJoin(html, 'index.html'));
});

export { homeRouter as default };