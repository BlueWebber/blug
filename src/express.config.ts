import { join as pathJoin } from 'path';
const __dirname = import.meta.dirname;

type Config ={
    port: number; 
    locals: {
        compileDebug: boolean; 
        cache: boolean;
    };
    views: string;
    viewsEngine: string;
}

const config: Config = {
    port: 3000,
    locals: {
        compileDebug: false,
        cache: true,
    },
    views: pathJoin(__dirname, 'routes'),
    viewsEngine: "pug",
}

export default config;