import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_media_reference_state" AS ENUM('unreferenced', 'draft-only', 'published-visible');
  CREATE TYPE "public"."enum_media_visibility" AS ENUM('public', 'protected');
  ALTER TABLE "media" ADD COLUMN "reference_state" "enum_media_reference_state" DEFAULT 'unreferenced';
  ALTER TABLE "media" ADD COLUMN "visibility" "enum_media_visibility" DEFAULT 'protected';
  CREATE INDEX "media_reference_state_idx" ON "media" USING btree ("reference_state");
  CREATE INDEX "media_visibility_idx" ON "media" USING btree ("visibility");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "media_reference_state_idx";
  DROP INDEX "media_visibility_idx";
  ALTER TABLE "media" DROP COLUMN "reference_state";
  ALTER TABLE "media" DROP COLUMN "visibility";
  DROP TYPE "public"."enum_media_reference_state";
  DROP TYPE "public"."enum_media_visibility";`)
}
