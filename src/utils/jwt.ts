import jwt from 'jsonwebtoken';
import type ms from 'ms';
import { enums } from "../db.ts";
import config from '../express.config.ts';

export const createToken = (subject: string, audience: enums.Role, expiresIn: ms.StringValue, extras?: Record<string, any>) => {
    return jwt.sign(extras || {}, 
        process.env.JWT_SECRET as string, 
        { 
            algorithm: config.jwtAlgorithm,
            subject, 
            audience, 
            expiresIn 
        }
    );
}

export const verifyToken = (token: string, opts?: jwt.VerifyOptions): jwt.JwtPayload | null => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET as string, opts) as jwt.JwtPayload;
    } catch {
        return null;
    }
}