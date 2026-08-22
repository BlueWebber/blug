-- DropForeignKey
ALTER TABLE "UserReactions" DROP CONSTRAINT "UserReactions_reactionId_fkey";

-- DropForeignKey
ALTER TABLE "UserReactions" DROP CONSTRAINT "UserReactions_userId_fkey";

-- AddForeignKey
ALTER TABLE "UserReactions" ADD CONSTRAINT "UserReactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserReactions" ADD CONSTRAINT "UserReactions_reactionId_fkey" FOREIGN KEY ("reactionId") REFERENCES "Reaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
