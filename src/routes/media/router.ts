import {static as expressStatic, Router} from 'express';
import type { Request, Response } from 'express';
import { authJwt, OnDenied } from '../../middleware/auth.ts';
import { enums } from '../../db.ts';
import { imageUpload } from '../../middleware/media.ts';
import config from '../../express.config.ts';
import { readdir, unlink } from 'node:fs/promises';
import { basename, dirname, resolve as resolvePath } from "path";

// No leading dot, no path separators.
const safeMediaName = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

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
    // Express has already decoded the param, so "..%2F..%2Fx" arrives as
    // "../../x". Only allow the characters our file names use (UUID names
    // and legacy media-<timestamp>-<random>.<ext> names): this rejects "/" and
    // backslash on every OS (on Linux a backslash is an ordinary filename
    // character, so basename() alone lets it through). Then refuse
    // anything that isn't a bare file name, and check the resolved path is
    // still directly inside the uploads folder.
    const mediaTitle = req.params['title'] as string;
    if (!safeMediaName.test(mediaTitle)) {
      return res.status(400).json({ message: "Invalid media name" });
    }
    const fileName = basename(mediaTitle);
    const uploadsDir = resolvePath(config.uploads);
    const path = resolvePath(uploadsDir, fileName);

    if (
      fileName !== mediaTitle ||
      fileName === "." ||
      fileName === ".." ||
      dirname(path) !== uploadsDir
    ) {
      return res.status(400).json({ message: "Invalid media name" });
    }

    try {
      await unlink(path);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return res.status(404).json({ message: "Media Not Found" });
      }
      throw err;
    }
    return res.status(204).end();
  }
)

export { mediaRouter as default };