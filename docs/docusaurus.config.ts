import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

// The arr version is the version of the root package.json, bumped and tagged
// by .github/workflows/version-bump.yml on every push to main. Reading it at
// docs build time keeps the version shown on the docs landing page in sync
// with the image the docs ship in. In the image build the root package.json
// is copied into the docs-builder stage (see Dockerfile).
function readArrVersion(): string {
  if (process.env.ARR_VERSION) {
    return process.env.ARR_VERSION;
  }
  for (const base of [__dirname, process.cwd()]) {
    try {
      const pkg = JSON.parse(
        readFileSync(join(base, '..', 'package.json'), 'utf8'),
      ) as {version?: string};
      if (pkg.version) {
        return pkg.version;
      }
    } catch {
      // try the next candidate
    }
  }
  return 'dev';
}

const arrVersion = readArrVersion();

const config: Config = {
  title: 'ARR docs',
  tagline: 'Documentation for the arr Payload CMS application',
  favicon: 'img/arr_logo_favicon.svg',

  customFields: {
    arrVersion,
  },

  future: {
    v4: true,
  },

  // The site is served from inside the arr image at /docs on every instance.
  url: 'https://witconsult.de',
  baseUrl: '/docs/',

  onBrokenLinks: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },
  trailingSlash: true,

  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'de'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          path: 'docs',
          routeBasePath: 'dev',
          sidebarPath: './sidebars.ts',
        },
        blog: {
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'editor',
        path: 'docs-editor',
        routeBasePath: 'editor',
        sidebarPath: './sidebarsEditor.ts',
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'design',
        path: 'docs-design',
        routeBasePath: 'design',
        sidebarPath: './sidebarsDesign.ts',
      },
    ],
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        language: ['en', 'de'],
        docsRouteBasePath: ['/dev', '/editor', '/design'],
        indexDocs: true,
        indexBlog: true,
        indexPages: false,
      },
    ],
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'ARR docs',
      logo: {
        alt: 'arr',
        src: 'img/arr_logo.svg',
      },
      items: [
        {
          // back to the arr main site — the docs are served inside the
          // app at /docs, so href '/' leaves the docs base path
          type: 'html',
          position: 'left',
          className: 'navbar-back-home',
          value:
            '<a href="/" title="Back to website" aria-label="Back to website">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" ' +
            'stroke="currentColor" stroke-width="2.5" stroke-linecap="round" ' +
            'stroke-linejoin="round" style="display:block">' +
            '<polyline points="15 18 9 12 15 6"></polyline></svg></a>',
        },
        {
          type: 'docSidebar',
          sidebarId: 'editorSidebar',
          docsPluginId: 'editor',
          position: 'left',
          label: 'Editor',
        },
        {
          type: 'docSidebar',
          sidebarId: 'designSidebar',
          docsPluginId: 'design',
          position: 'left',
          label: 'Design',
        },
        {
          type: 'docSidebar',
          sidebarId: 'devSidebar',
          position: 'left',
          label: 'Developer',
        },
        {to: '/blog', label: 'Release-Blog', position: 'left'},
        {
          type: 'docsVersionDropdown',
          position: 'right',
        },
        {
          type: 'localeDropdown',
          position: 'right',
        },
        {
          href: 'https://github.com/Wisniewski-IT/arr',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      logo: {
        alt: 'WIT — a product by witconsult',
        src: 'img/wit_logo.svg',
        href: 'https://w1t.org',
        target: '_blank',
        width: 120,
      },
      links: [
        {
          title: 'Docs',
          items: [
            {label: 'Developer', to: '/dev/intro'},
            {label: 'Editor', to: '/editor/'},
            {label: 'Design', to: '/design/'},
            {label: 'Release-Blog', to: '/blog'},
          ],
        },
      ],
      copyright: `ARR is a WIT product. Copyright © ${new Date().getFullYear()} witconsult.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
