import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_media_animation_state" AS ENUM('animated', 'static', 'unknown');
  ALTER TABLE "media" ADD COLUMN "animation_state" "enum_media_animation_state" DEFAULT 'unknown';
  ALTER TABLE "media" ADD COLUMN "has_alpha" boolean;
  ALTER TABLE "media" ADD COLUMN "intrinsic_width" numeric;
  ALTER TABLE "media" ADD COLUMN "intrinsic_height" numeric;
  CREATE INDEX "media_animation_state_idx" ON "media" USING btree ("animation_state");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "media_animation_state_idx";
  ALTER TABLE "media" DROP COLUMN "animation_state";
  ALTER TABLE "media" DROP COLUMN "has_alpha";
  ALTER TABLE "media" DROP COLUMN "intrinsic_width";
  ALTER TABLE "media" DROP COLUMN "intrinsic_height";
  DROP TYPE "public"."enum_media_animation_state";`)
}
