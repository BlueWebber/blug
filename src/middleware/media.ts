import multer from "multer";
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join as pathJoin } from "path";
import { fileTypeFromBuffer } from "file-type";
import type { Request, Response, NextFunction, RequestHandler } from "express";
import config from "../express.config.ts";

export const maxUploadBytes = 5 * 1024 * 1024;

// Extension (as file-type reports it) -> MIME type. Nothing else is stored:
// no SVG, no HTML.
const allowedImageTypes = new Map<string, string>([
  ["jpg", "image/jpeg"],
  ["png", "image/png"],
  ["webp", "image/webp"],
  ["gif", "image/gif"],
]);

// Held in memory (bounded by the size limit) until the magic bytes have been
// checked, so an unchecked file never lands in the public uploads folder.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxUploadBytes, files: 1 },
});

const receive =
  (fieldName: string): RequestHandler =>
  (req, res, next) => {
    upload.single(fieldName)(req, res, (err: unknown) => {
      if (!err) {
        return next();
      }

      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE" || err.code === "LIMIT_FILE_COUNT") {
          return res.status(413).json({
            message: `Upload one file of at most ${maxUploadBytes / 1024 / 1024} MB`,
          });
        }
        return res.status(400).json({ message: err.message });
      }

      next(err);
    });
  };

// Never trusts file.mimetype or file.originalname: the type comes from the
// file's content, and the stored name is a fresh UUID plus that type's
// extension.
const store = async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const detected = await fileTypeFromBuffer(file.buffer);
  if (!detected || allowedImageTypes.get(detected.ext) !== detected.mime) {
    return res
      .status(415)
      .json({ message: "Only JPEG, PNG, WebP and GIF images are allowed" });
  }

  const filename = `${randomUUID()}.${detected.ext}`;
  await writeFile(pathJoin(config.uploads, filename), file.buffer, {
    flag: "wx",
  });

  res.locals.storedFilename = filename;
  next();
};

export const imageUpload = (fieldName: string): RequestHandler[] => [
  receive(fieldName),
  store,
];
