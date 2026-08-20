import multer from 'multer';
import config from "../express.config.ts";
import { extname } from "path";

export type ExtendedFile = Express.Multer.File & {
    ext: string;
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, config.uploads);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = extname(file.originalname);
    (file as ExtendedFile).ext = ext;
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({ storage: storage });

export const singleUpload = (fileName: string) => upload.single(fileName);