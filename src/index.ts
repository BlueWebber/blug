import express from 'express';
import config from './express.config.ts';
import indexRouter from './indexRouter.ts';

const app = express();
app.use('/', indexRouter);

app.listen(config.port, () => {
  console.log(`Example app listening on port ${config.port}`);
});