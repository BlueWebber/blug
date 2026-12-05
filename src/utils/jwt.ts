import jwt from 'jsonwebtoken';
import type ms from 'ms';
import { enums, prisma } from "../db.ts";
import config from '../express.config.ts';

export const createToken = async (subject: string, audience: enums.Role, expiresIn: ms.StringValue, extras: Record<string, any> = {}) => {
    const username = (await prisma.user.findUnique({where: {id: subject}}))?.username;

    return jwt.sign({username, ...extras}, 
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
        // algorithms goes last so a caller can't widen it.
        return jwt.verify(token, process.env.JWT_SECRET as string, {
            ...opts,
            algorithms: [config.jwtAlgorithm],
        }) as jwt.JwtPayload;
    } catch {
        return null;
    }
}