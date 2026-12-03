-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "public"."admins" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ballot_submissions" (
    "id" SERIAL NOT NULL,
    "election_id" INTEGER NOT NULL,
    "voucher_id" INTEGER NOT NULL,
    "voter_name" VARCHAR(255),
    "submitted_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ballot_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."elections" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "status" VARCHAR(20) DEFAULT 'draft',
    "voting_method" VARCHAR(20) DEFAULT 'direct',
    "shuffle_candidates" BOOLEAN DEFAULT true,
    "require_voter_name" BOOLEAN DEFAULT false,
    "seal_results" BOOLEAN DEFAULT true,
    "show_results_after_vote" BOOLEAN DEFAULT false,
    "live_election_monitor" BOOLEAN DEFAULT false,
    "allow_skip_positions" BOOLEAN DEFAULT false,
    "start_date" TIMESTAMPTZ(6),
    "end_date" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "elections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."nominee_pool" (
    "id" SERIAL NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255),
    "division" VARCHAR(100),
    "role" VARCHAR(50),
    "photo_url" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nominee_pool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."position_nominees" (
    "id" SERIAL NOT NULL,
    "position_id" INTEGER NOT NULL,
    "nominee_id" INTEGER NOT NULL,

    CONSTRAINT "position_nominees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."positions" (
    "id" SERIAL NOT NULL,
    "election_id" INTEGER NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER DEFAULT 0,
    "max_votes" INTEGER DEFAULT 1,
    "restricted_to_group_id" INTEGER,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "positions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."voter_groups" (
    "id" SERIAL NOT NULL,
    "election_id" INTEGER NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voter_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."votes" (
    "id" SERIAL NOT NULL,
    "election_id" INTEGER NOT NULL,
    "position_id" INTEGER NOT NULL,
    "voucher_id" INTEGER NOT NULL,
    "nominee_id" INTEGER NOT NULL,
    "cast_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "votes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."vouchers" (
    "id" SERIAL NOT NULL,
    "election_id" INTEGER NOT NULL,
    "group_id" INTEGER,
    "code" VARCHAR(50) NOT NULL,
    "voter_name" VARCHAR(255),
    "is_used" BOOLEAN DEFAULT false,
    "used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vouchers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admins_email_key" ON "public"."admins"("email" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "admins_username_key" ON "public"."admins"("username" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ballot_submissions_election_id_voucher_id_key" ON "public"."ballot_submissions"("election_id" ASC, "voucher_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "position_nominees_position_id_nominee_id_key" ON "public"."position_nominees"("position_id" ASC, "nominee_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "idx_votes_direct" ON "public"."votes"("position_id" ASC, "voucher_id" ASC, "nominee_id" ASC);

-- CreateIndex
CREATE INDEX "idx_vouchers_code" ON "public"."vouchers"("code" ASC);

-- CreateIndex
CREATE INDEX "idx_vouchers_election" ON "public"."vouchers"("election_id" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "vouchers_code_key" ON "public"."vouchers"("code" ASC);

-- AddForeignKey
ALTER TABLE "public"."ballot_submissions" ADD CONSTRAINT "ballot_submissions_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "public"."elections"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."ballot_submissions" ADD CONSTRAINT "ballot_submissions_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "public"."vouchers"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."position_nominees" ADD CONSTRAINT "position_nominees_nominee_id_fkey" FOREIGN KEY ("nominee_id") REFERENCES "public"."nominee_pool"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."position_nominees" ADD CONSTRAINT "position_nominees_position_id_fkey" FOREIGN KEY ("position_id") REFERENCES "public"."positions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."positions" ADD CONSTRAINT "positions_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "public"."elections"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."positions" ADD CONSTRAINT "positions_restricted_to_group_id_fkey" FOREIGN KEY ("restricted_to_group_id") REFERENCES "public"."voter_groups"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."voter_groups" ADD CONSTRAINT "voter_groups_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "public"."elections"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."votes" ADD CONSTRAINT "votes_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "public"."elections"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."votes" ADD CONSTRAINT "votes_nominee_id_fkey" FOREIGN KEY ("nominee_id") REFERENCES "public"."position_nominees"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."votes" ADD CONSTRAINT "votes_position_id_fkey" FOREIGN KEY ("position_id") REFERENCES "public"."positions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."votes" ADD CONSTRAINT "votes_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "public"."vouchers"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."vouchers" ADD CONSTRAINT "vouchers_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "public"."elections"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."vouchers" ADD CONSTRAINT "vouchers_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "public"."voter_groups"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- CHECK constraints (not representable in schema.prisma)
ALTER TABLE "elections" ADD CONSTRAINT "elections_status_check" CHECK ("status" IN ('draft', 'published', 'closed'));
ALTER TABLE "elections" ADD CONSTRAINT "elections_voting_method_check" CHECK ("voting_method" IN ('direct', 'multi_vote'));
