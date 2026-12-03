/*
  Warnings:

  - Made the column `created_at` on table `admins` required. This step will fail if there are existing NULL values in that column.
  - Made the column `submitted_at` on table `ballot_submissions` required. This step will fail if there are existing NULL values in that column.
  - Made the column `status` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `voting_method` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `shuffle_candidates` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `require_voter_name` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `seal_results` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `show_results_after_vote` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `live_election_monitor` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `allow_skip_positions` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `created_at` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `updated_at` on table `elections` required. This step will fail if there are existing NULL values in that column.
  - Made the column `created_at` on table `nominee_pool` required. This step will fail if there are existing NULL values in that column.
  - Made the column `sort_order` on table `positions` required. This step will fail if there are existing NULL values in that column.
  - Made the column `max_votes` on table `positions` required. This step will fail if there are existing NULL values in that column.
  - Made the column `created_at` on table `positions` required. This step will fail if there are existing NULL values in that column.
  - Made the column `created_at` on table `voter_groups` required. This step will fail if there are existing NULL values in that column.
  - Made the column `cast_at` on table `votes` required. This step will fail if there are existing NULL values in that column.
  - Made the column `is_used` on table `vouchers` required. This step will fail if there are existing NULL values in that column.
  - Made the column `created_at` on table `vouchers` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "ballot_submissions" DROP CONSTRAINT "ballot_submissions_election_id_fkey";

-- DropForeignKey
ALTER TABLE "ballot_submissions" DROP CONSTRAINT "ballot_submissions_voucher_id_fkey";

-- DropForeignKey
ALTER TABLE "position_nominees" DROP CONSTRAINT "position_nominees_nominee_id_fkey";

-- DropForeignKey
ALTER TABLE "position_nominees" DROP CONSTRAINT "position_nominees_position_id_fkey";

-- DropForeignKey
ALTER TABLE "positions" DROP CONSTRAINT "positions_election_id_fkey";

-- DropForeignKey
ALTER TABLE "positions" DROP CONSTRAINT "positions_restricted_to_group_id_fkey";

-- DropForeignKey
ALTER TABLE "voter_groups" DROP CONSTRAINT "voter_groups_election_id_fkey";

-- DropForeignKey
ALTER TABLE "votes" DROP CONSTRAINT "votes_election_id_fkey";

-- DropForeignKey
ALTER TABLE "votes" DROP CONSTRAINT "votes_nominee_id_fkey";

-- DropForeignKey
ALTER TABLE "votes" DROP CONSTRAINT "votes_position_id_fkey";

-- DropForeignKey
ALTER TABLE "votes" DROP CONSTRAINT "votes_voucher_id_fkey";

-- DropForeignKey
ALTER TABLE "vouchers" DROP CONSTRAINT "vouchers_election_id_fkey";

-- DropForeignKey
ALTER TABLE "vouchers" DROP CONSTRAINT "vouchers_group_id_fkey";

-- AlterTable
ALTER TABLE "admins" ALTER COLUMN "created_at" SET NOT NULL;

-- AlterTable
ALTER TABLE "ballot_submissions" ALTER COLUMN "submitted_at" SET NOT NULL;

-- AlterTable
ALTER TABLE "elections" ALTER COLUMN "status" SET NOT NULL,
ALTER COLUMN "voting_method" SET NOT NULL,
ALTER COLUMN "shuffle_candidates" SET NOT NULL,
ALTER COLUMN "require_voter_name" SET NOT NULL,
ALTER COLUMN "seal_results" SET NOT NULL,
ALTER COLUMN "show_results_after_vote" SET NOT NULL,
ALTER COLUMN "live_election_monitor" SET NOT NULL,
ALTER COLUMN "allow_skip_positions" SET NOT NULL,
ALTER COLUMN "created_at" SET NOT NULL,
ALTER COLUMN "updated_at" SET NOT NULL;

-- AlterTable
ALTER TABLE "nominee_pool" ALTER COLUMN "created_at" SET NOT NULL;

-- AlterTable
ALTER TABLE "positions" ALTER COLUMN "sort_order" SET NOT NULL,
ALTER COLUMN "max_votes" SET NOT NULL,
ALTER COLUMN "created_at" SET NOT NULL;

-- AlterTable
ALTER TABLE "voter_groups" ALTER COLUMN "created_at" SET NOT NULL;

-- AlterTable
ALTER TABLE "votes" ALTER COLUMN "cast_at" SET NOT NULL;

-- AlterTable
ALTER TABLE "vouchers" ALTER COLUMN "is_used" SET NOT NULL,
ALTER COLUMN "created_at" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "voter_groups" ADD CONSTRAINT "voter_groups_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "elections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vouchers" ADD CONSTRAINT "vouchers_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "elections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vouchers" ADD CONSTRAINT "vouchers_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "voter_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "positions" ADD CONSTRAINT "positions_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "elections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "positions" ADD CONSTRAINT "positions_restricted_to_group_id_fkey" FOREIGN KEY ("restricted_to_group_id") REFERENCES "voter_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "position_nominees" ADD CONSTRAINT "position_nominees_position_id_fkey" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "position_nominees" ADD CONSTRAINT "position_nominees_nominee_id_fkey" FOREIGN KEY ("nominee_id") REFERENCES "nominee_pool"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "votes" ADD CONSTRAINT "votes_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "elections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "votes" ADD CONSTRAINT "votes_position_id_fkey" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "votes" ADD CONSTRAINT "votes_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "vouchers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "votes" ADD CONSTRAINT "votes_nominee_id_fkey" FOREIGN KEY ("nominee_id") REFERENCES "position_nominees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ballot_submissions" ADD CONSTRAINT "ballot_submissions_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "elections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ballot_submissions" ADD CONSTRAINT "ballot_submissions_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "vouchers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
