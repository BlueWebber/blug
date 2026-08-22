import type {Request, Response, NextFunction} from 'express';
import { join as pathJoin } from 'path';
import {renderFile} from 'pug';

const errorDir = pathJoin(import.meta.dirname, '..', 'routes', 'errorHandler');

export const notFound = (req: Request, res: Response, next: NextFunction) => {
  if (res.locals.value) {
    return res.status(404).json({message: "Not Found"});
  };

  return res.status(404).send(
    renderFile(
            pathJoin(errorDir, 'html', 'index.pug'), 
            {title: "404", err: {code: "404", desc: "Sorry, this page doesn't exist!"}}
        )
    );
};

export const invalidJson = (err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError  && 'body' in err) {
        return res.status(400).json({ 
            message: 'Invalid JSON payload provided.' 
        });
    }
    next();
};

export const internalError = (err: Error, req: Request, res: Response, next: NextFunction) => {
  console.log(err);
  if (res.locals.value) {
    return res.status(500).json({message: "Internal Error"});
  }

  return res.status(500).send(
    renderFile(
            pathJoin(errorDir, 'html', 'index.pug'), 
            {title: "500", err: {code: "500", desc: "Sorry, technical difficulties!"}}
        )
    );
};
