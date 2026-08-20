import { join as pathJoin } from 'path';
import ms from "ms";
import type { Algorithm } from 'jsonwebtoken';
const __dirname = import.meta.dirname;

type Config ={
    port: number; 
    locals: {
        compileDebug: boolean; 
        cache: boolean;
    };
    views: string;
    viewsEngine: string;
    authCookieName: string;
    authDuration: ms.StringValue;
    jwtAlgorithm: Algorithm;
    uploads: string;
}

const config: Config = {
    port: 3000,
    locals: {
        compileDebug: false,
        cache: true,
    },
    views: pathJoin(__dirname, 'routes'),
    viewsEngine: "pug",
    authCookieName: 'auth',
    authDuration: '1d',
    jwtAlgorithm: "HS256",
    uploads: pathJoin(__dirname, '..', '..', 'uploads'),
}

export default config;