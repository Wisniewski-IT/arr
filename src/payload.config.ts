import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Structures } from './collections/Structures'
import { Theme } from './globals/Theme'
import { pluginTemplate } from './plugins/plugin-template'
import { jobs } from './plugins/jobs'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      // vendored nav: adds "Review new" (/review) after the Media entry —
      // spec +wit/specs/arr/preview-confirm/
      Nav: {
        exportName: 'ReviewNav',
        path: '/components/admin/review-nav',
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      // /api/og is public and renders a satori+sharp image per request —
      // we don't use the admin OG image, so disable the endpoint.
      defaultOGImageType: 'off',
    },
    // dev platforms (compose dev stacks incl. the test vhost) opt in via
    // PAYLOAD_DEV_AUTOLOGIN=1 — never set in production: the admin then
    // logs in automatically with the seeded dev user. Production images
    // run without the variable and are unaffected.
    ...(process.env.PAYLOAD_DEV_AUTOLOGIN === '1'
      ? {
          autoLogin: {
            email: process.env.PAYLOAD_SEED_ADMIN_EMAIL ?? 'local@test.com',
            password: process.env.PAYLOAD_SEED_ADMIN_PASSWORD ?? 'your-password',
          },
        }
      : {}),
  },
  collections: [Users, Media, Pages, Posts, Structures],
  globals: [Theme],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // In dev this resolves to src/migrations (the .ts sources). In the
    // production image, migrate.js is an esbuild bundle at /app — this
    // resolves to /app/migrations, the bundled .js files. Without it,
    // findMigrationDir picks the traced src/migrations/*.ts in the image
    // and plain node dies on the .ts extension.
    migrationDir: path.resolve(dirname, 'migrations'),
    pool: {
      // DATABASE_URI is the canonical name (wit.docker_apps template);
      // DATABASE_URL is kept as a fallback for older deployments
      connectionString:
        process.env.DATABASE_URI || process.env.DATABASE_URL || '',
    },
  }),
  plugins: [
    pluginTemplate({ enabled: true }),
    jobs({
      enabled: true,
      defaultApplicationEmail: process.env.JOBS_APPLICATION_EMAIL,
    }),
  ],
  sharp,
})
