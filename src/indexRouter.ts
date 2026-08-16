import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
import pug from 'pug';

import postsRouter from './routes/posts/router.ts';

const __dirname = import.meta.dirname;
const globalDir = pathJoin(__dirname, 'routes', 'global');
const publicDir = pathJoin(globalDir, 'public');
const template = pathJoin(globalDir, 'index.pug');

const indexRouter = Router();

indexRouter.use('/public', expressStatic(publicDir));
indexRouter.use('/posts', postsRouter);

indexRouter.get("/", (req, res) => res.send(pug.renderFile(template, {title: "Home"})));
export default indexRouter;
