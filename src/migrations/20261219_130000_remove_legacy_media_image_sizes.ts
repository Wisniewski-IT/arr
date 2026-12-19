import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import fs from 'fs/promises'
import path from 'path'

const MEDIA_DIR = path.resolve(process.cwd(), 'media')

type LegacyMediaRow = Record<string, number | string | undefined>

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const { rows } = await db.execute(sql`SELECT id, sizes_avatar_filename, sizes_card_filename, sizes_content_filename, sizes_hero_filename, sizes_logo_filename FROM "media"`) as { rows: LegacyMediaRow[] }
  const derivativeFilenames = new Set<string>()
  for (const row of rows) {
    for (const size of ['avatar', 'card', 'content', 'hero', 'logo']) {
      const filename = row[`sizes_${size}_filename`]
      if (typeof filename === 'string' && filename) derivativeFilenames.add(filename)
    }

  }

  await Promise.all([...derivativeFilenames].map(async (filename) => {
    if (!filename.includes('/') && !filename.includes('\\')) {
      await fs.rm(path.join(MEDIA_DIR, filename), { force: true })
    }
  }))

  await db.execute(sql`
  DROP INDEX "media_sizes_avatar_sizes_avatar_filename_idx";
  DROP INDEX "media_sizes_card_sizes_card_filename_idx";
  DROP INDEX "media_sizes_logo_sizes_logo_filename_idx";
  DROP INDEX "media_sizes_content_sizes_content_filename_idx";
  DROP INDEX "media_sizes_hero_sizes_hero_filename_idx";
  ALTER TABLE "media" DROP COLUMN "sizes_avatar_url";
  ALTER TABLE "media" DROP COLUMN "sizes_avatar_width";
  ALTER TABLE "media" DROP COLUMN "sizes_avatar_height";
  ALTER TABLE "media" DROP COLUMN "sizes_avatar_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_avatar_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_avatar_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_card_url";
  ALTER TABLE "media" DROP COLUMN "sizes_card_width";
  ALTER TABLE "media" DROP COLUMN "sizes_card_height";
  ALTER TABLE "media" DROP COLUMN "sizes_card_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_card_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_card_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_content_url";
  ALTER TABLE "media" DROP COLUMN "sizes_content_width";
  ALTER TABLE "media" DROP COLUMN "sizes_content_height";
  ALTER TABLE "media" DROP COLUMN "sizes_content_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_content_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_content_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_url";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_width";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_height";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_logo_url";
  ALTER TABLE "media" DROP COLUMN "sizes_logo_width";
  ALTER TABLE "media" DROP COLUMN "sizes_logo_height";
  ALTER TABLE "media" DROP COLUMN "sizes_logo_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_logo_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_logo_filename";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "media" ADD COLUMN "sizes_avatar_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_avatar_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_avatar_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_avatar_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_avatar_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_avatar_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_card_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_card_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_card_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_card_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_card_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_card_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_content_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_content_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_content_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_content_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_content_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_content_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_logo_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_logo_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_logo_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_logo_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_logo_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_logo_filename" varchar;
  CREATE INDEX "media_sizes_avatar_sizes_avatar_filename_idx" ON "media" USING btree ("sizes_avatar_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_content_sizes_content_filename_idx" ON "media" USING btree ("sizes_content_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE INDEX "media_sizes_logo_sizes_logo_filename_idx" ON "media" USING btree ("sizes_logo_filename");`)
}
