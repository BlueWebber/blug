import Joi from 'joi';
import type {Request, Response, NextFunction} from "express";

export const validateJson = (schema: Joi.ObjectSchema<any>) => (req: Request, res: Response, next: NextFunction) => {
  const {error, value} = schema.validate(req.body, {
    errors: {
        wrap: {
          label: false // Removes the double quotes around field labels
        }
      }
    }
  );
  if (error) {
    res.locals.error = error.message.charAt(0).toUpperCase() + error.message.slice(1)
  }
  res.locals.value = value;
  return next();
}
