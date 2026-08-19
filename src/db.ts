import { PrismaClient } from "./generated/prisma/client.ts";
import * as enums from "./generated/prisma/enums.ts";
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();
// Create the native database pool connection
const pool = new pg.Pool({ connectionString: process.env.DB_URL });

// Create the Prisma driver adapter wrapper
const adapter = new PrismaPg(pool);

// Instantiate the Prisma Client with the mandatory adapter option
const prisma = new PrismaClient({ adapter });

export {enums, prisma};