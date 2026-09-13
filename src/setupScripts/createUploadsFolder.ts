import fs from 'fs';
import path from 'path';

const uploadsPath = path.resolve(process.cwd(), '..',  '..', 'uploads');

if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath);
    console.log("Created Uploads Folder");
} else {
    console.log("Uploads folder exists");
}
