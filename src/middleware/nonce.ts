import crypto from "crypto";
import type { Request, Response, NextFunction } from "express";

const generateNonce = (req: Request, res: Response, next: NextFunction) => {
  res.locals.cspNonce = crypto.randomBytes(32).toString("base64");
  next();
};

export default generateNonce;
