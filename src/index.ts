import express from 'express';
import cookieParser from 'cookie-parser';
import config from './express.config.ts';
import indexRouter from './indexRouter.ts';
import "./db.ts";

const app = express();
app.locals = {...app.locals, ...config.locals};
app.use(cookieParser());
app.use(express.json());

app.use('/', indexRouter);

app.set('views', config.views);
app.set('view engine', config.viewsEngine);

app.listen(config.port, () => {
  console.log(`App listening on port ${config.port}`);
});