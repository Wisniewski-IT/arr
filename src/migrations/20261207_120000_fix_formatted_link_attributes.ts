import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

import { applyLinkAttributes } from '../lib/markdownAttributes'

const fixJsonColumn = async (
  db: MigrateUpArgs['db'],
  table: string,
  column: string,
): Promise<void> => {
  const quotedTable = sql.raw(`"${table}"`)
  const quotedColumn = sql.raw(`"${column}"`)
  const result = await db.execute(
    sql`SELECT "id", ${quotedColumn} FROM ${quotedTable} WHERE ${quotedColumn} IS NOT NULL`,
  )

  for (const row of result.rows as ({ id: number } & Record<string, unknown>)[]) {
    const raw = row[column]
    const content = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!content || typeof content !== 'object') {
      continue
    }
    if (
      applyLinkAttributes(
        content as Parameters<typeof applyLinkAttributes>[0],
      )
    ) {
      await db.execute(
        sql`UPDATE ${quotedTable} SET ${quotedColumn} = ${JSON.stringify(content)}::jsonb WHERE "id" = ${row.id}`,
      )
    }
  }
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const sections = ['description', 'responsibilities', 'qualifications', 'benefits', 'contacts']
  const targets: [table: string, column: string][] = [
    ['pages', 'content'],
    ['_pages_v', 'version_content'],
    ['posts', 'content'],
    ['_posts_v', 'version_content'],
    ...sections.map((section): [string, string] => ['jobs', section]),
    ...sections.map((section): [string, string] => ['_jobs_v', `version_${section}`]),
  ]

  for (const [table, column] of targets) {
    await fixJsonColumn(db, table, column)
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
