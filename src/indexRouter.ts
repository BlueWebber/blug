import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
import {renderFile} from 'pug';

import postsRouter from './routes/posts/router.ts';
import loginRouter from './routes/login/router.ts';
import registerRouter from './routes/register/router.ts';
import contactRouter from './routes/contact/router.ts';
import aboutRouter from './routes/about/router.ts';
import homeRouter from './routes/home/router.ts';
import adminRouter from './routes/adminPanel/router.ts';

const __dirname = import.meta.dirname;
const globalDir = pathJoin(__dirname, 'routes', 'global');
const publicDir = pathJoin(globalDir, 'public');
const errorDir = pathJoin(__dirname, 'routes', 'errorHandler');

const indexRouter = Router();

indexRouter.use('/', homeRouter);
indexRouter.use('/public', expressStatic(publicDir));
indexRouter.use('/posts', postsRouter);
indexRouter.use('/login', loginRouter);
indexRouter.use('/register', registerRouter);
indexRouter.use('/contact', contactRouter);
indexRouter.use('/about-blug', aboutRouter);
indexRouter.use('/admin', adminRouter);

indexRouter.use((req, res, next) => {
  return res.status(404).send(renderFile(pathJoin(errorDir, 'html', 'index.pug'), {title: "404", err: {code: "404", desc: "Sorry, this page doesn't exist!"}}));
});

// @ts-ignore
indexRouter.use((err, req, res, next) => {
  console.log(err);
  return res.status(500).send(renderFile(pathJoin(errorDir, 'html', 'index.pug'), {title: "500", err: {code: "500", desc: "Sorry, technical difficulties!"}}));
});

export default indexRouter;
