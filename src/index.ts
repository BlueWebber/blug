import express from 'express';
import config from './express.config.ts';
import indexRouter from './indexRouter.ts';

const app = express();
app.locals = {...app.locals, ...config.locals};
app.use('/', indexRouter);

app.set('views', config.views);
app.set('view engine', config.viewsEngine);

app.listen(config.port, () => {
  console.log(`App listening on port ${config.port}`);
});