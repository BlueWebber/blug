import {static as expressStatic, Router} from 'express';
import type { Request, Response } from 'express';
import { authJwt, OnDenied } from '../../middleware/auth.ts';
import { enums } from '../../db.ts';
import { imageUpload } from '../../middleware/media.ts';
import config from '../../express.config.ts';
import { readdir, unlink } from 'node:fs/promises';
import { join as pathJoin } from "path";

const mediaRouter = Router();
mediaRouter.use('/', expressStatic(config.uploads));

const uploaded = (req: Request, res: Response) => {
  const filename: string = res.locals.storedFilename;
  return res.status(201).json({ filename, url: `/media/${filename}` });
};

mediaRouter.post('/admin', 
  authJwt(OnDenied.Redirect, {audience: enums.Role.ADMIN}, "/admin"), 
  imageUpload('media'), 
  uploaded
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
  imageUpload('media'), 
  uploaded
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