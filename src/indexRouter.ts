import homeRouter from './routes/home/router.ts';
import Router from 'express';

const indexRouter = Router();
indexRouter.use("/", homeRouter);

export default indexRouter;
