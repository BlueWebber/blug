/*
  Warnings:

  - You are about to drop the column `thumbnailId` on the `Notification` table. All the data in the column will be lost.
  - You are about to alter the column `url` on the `Notification` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(2048)`.
  - You are about to drop the column `thumbnailId` on the `Post` table. All the data in the column will be lost.
  - You are about to drop the column `pfpId` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `Media` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `thumbnailUrl` to the `Notification` table without a default value. This is not possible if the table is not empty.
  - Added the required column `thumbnailUrl` to the `Post` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Notification" DROP CONSTRAINT "Notification_thumbnailId_fkey";

-- DropForeignKey
ALTER TABLE "Post" DROP CONSTRAINT "Post_thumbnailId_fkey";

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_pfpId_fkey";

-- DropIndex
DROP INDEX "User_pfpId_key";

-- AlterTable
ALTER TABLE "Notification" DROP COLUMN "thumbnailId",
ADD COLUMN     "thumbnailUrl" VARCHAR(2048) NOT NULL,
ALTER COLUMN "url" SET DATA TYPE VARCHAR(2048);

-- AlterTable
ALTER TABLE "Post" DROP COLUMN "thumbnailId",
ADD COLUMN     "thumbnailUrl" VARCHAR(2048) NOT NULL;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "pfpId",
ADD COLUMN     "pfpUrl" VARCHAR(2048);

-- DropTable
DROP TABLE "Media";
