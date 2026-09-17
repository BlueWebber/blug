import type { Request, Response, NextFunction } from "express";

const recaptcha = (req: Request, res: Response, next: NextFunction) => {
  res.locals.captcha = {
    siteKey: process.env.CAPTCHA_SITE_KEY,
    siteSecret: process.env.CAPTCHA_SITE_SECRET,
  };
  next();
};

export default recaptcha;
