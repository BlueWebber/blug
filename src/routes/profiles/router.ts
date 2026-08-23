import {static as expressStatic, Router} from 'express';
import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;
const html = pathJoin(__dirname, 'html');
const css = pathJoin(__dirname, 'css');
const js = pathJoin(__dirname, 'js');


const profilesRouter = Router();
profilesRouter.use('/css', expressStatic(css));
profilesRouter.use('/js', expressStatic(js));

profilesRouter.get('/me', (req, res) => {
  return res.render(pathJoin(html, 'index.pug'), {title: "My Profile", 
    profile: {
      username: "BlueWebber", 
      email: "bluewebber@tanta.dev", 
      bio: "Software engineer, Passionate dev, Software engineer, Passionate dev, Software engineer, Passionate dev, Software engineer, Passionate dev, Software engineer, Passionate dev, Software engineer, Passionate dev, Software engineer, Passionate dev, Software engineer, Passionate dev, Software engineer, Passionate dev, Software engineer, Passionate dev"
    }});
});

export { profilesRouter as default };