import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_media_media_kind" AS ENUM('image', 'non-image');
  ALTER TABLE "media" ADD COLUMN "media_kind" "enum_media_media_kind" DEFAULT 'non-image';
  CREATE INDEX "media_media_kind_idx" ON "media" USING btree ("media_kind");
  UPDATE "media" SET "media_kind" = 'image'
   WHERE "mime_type" LIKE 'image/%'
      OR "filename" ~* '\.(avif|gif|ico|jpe?g|png|svg|webp)$';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "media_media_kind_idx";
  ALTER TABLE "media" DROP COLUMN "media_kind";
  DROP TYPE "public"."enum_media_media_kind";`)
}
