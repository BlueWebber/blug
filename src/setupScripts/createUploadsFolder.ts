import fs from 'fs';
import path from 'path';
import { projectRoot } from './envHandler.ts';

const uploadsPath = path.join(projectRoot, 'uploads');

if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath);
    console.log("Created Uploads Folder");
} else {
    console.log("Uploads folder exists");
}
