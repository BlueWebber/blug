/*
  Warnings:

  - A unique constraint covering the columns `[reactionId,userId]` on the table `UserReactions` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "UserReactions_reactionId_userId_key" ON "UserReactions"("reactionId", "userId");
