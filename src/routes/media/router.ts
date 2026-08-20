import {static as expressStatic, Router} from 'express';
import { authJwt, OnDenied } from '../../middleware/auth.ts';
import { enums } from '../../db.ts';
import { singleUpload } from '../../middleware/media.ts';
import config from '../../express.config.ts';
import { readdir, unlink } from 'node:fs/promises';
import { join as pathJoin } from "path";

const mediaRouter = Router();
mediaRouter.use('/', expressStatic(config.uploads));

mediaRouter.post('/admin', 
  authJwt(OnDenied.Redirect, {audience: enums.Role.ADMIN}, "/admin"), 
  singleUpload('media'), 
  (req, res) => {
    return res.status(204).end();
  }
);

mediaRouter.get('/all', 
   authJwt(OnDenied.Redirect, {audience: enums.Role.ADMIN}, "/admin"),
   async (req, res) => {
    const files = await readdir(config.uploads);
    res.status(200).json({ files })
  }
);

mediaRouter.post('/', 
  authJwt(OnDenied.Json, {audience: enums.Role.USER}), 
  singleUpload('media'), 
  (req, res) => {
    return res.status(204).end();
  }
);

mediaRouter.delete('/:title', 
  authJwt(OnDenied.Redirect, {audience: enums.Role.ADMIN}, "/admin"), 
  async (req, res) => {
    let mediaTitle = req.params['title'] as string;
    mediaTitle = mediaTitle.replace("..", "").replace("/", "").replace("\\", "");
    const path = pathJoin(config.uploads, mediaTitle);
    await unlink(path);
    return res.status(204).end();
  }
)

export { mediaRouter as default };