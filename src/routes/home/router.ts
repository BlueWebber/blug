import Router from 'express';

const homeRouter = Router();

homeRouter.get('/', (req, res) => {
  res.send('Welcome to the Home Page!');
});

export { homeRouter as default };