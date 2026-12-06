import { RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Page } from '@/payload-types'
import { jsxConverters } from '@/lib/jsx-converters'
import { withPublishedWordDiff } from '@/lib/preview-diff'
import { annotateWordDiff } from '@/lib/word-diff'

// Spec: +wit/specs/arr/preview-confirm/ A29 — word-level preview diff
// against the last published version.
type RichTextData = NonNullable<Page['content']>

const richText = (text: string, format = 0): RichTextData => ({
  root: {
    children: [
      {
        children: [
          {
            detail: 0,
            format,
            mode: 'normal',
            style: '',
            text,
            type: 'text',
            version: 1,
          },
        ],
        direction: 'ltr',
        format: '',
        indent: 0,
        type: 'paragraph',
        version: 1,
      },
    ],
    direction: 'ltr',
    format: '',
    indent: 0,
    type: 'root',
    version: 1,
  },
})

const render = (data: RichTextData) =>
  renderToStaticMarkup(<RichText converters={jsxConverters} data={data} />)

describe('preview word diff', () => {
  it('renders replaced words as deletion plus insertion markup', () => {
    const draft = annotateWordDiff(
      richText('Alpha new omega.'),
      richText('Alpha old omega.'),
    )

    expect(render(draft)).toBe(
      '<div class="payload-richtext"><p>Alpha <del>old</del> ' +
        '<ins>new</ins> omega.</p></div>',
    )
  })

  it('marks inserted words without marking whitespace or punctuation', () => {
    const draft = annotateWordDiff(
      richText('Alpha new omega!'),
      richText('Alpha omega!'),
    )

    expect(render(draft)).toContain('Alpha <ins>new</ins> omega!')
    expect(render(draft)).not.toContain('<ins> </ins>')
    expect(render(draft)).not.toContain('<ins>!</ins>')
  })

  it('renders removed word sequences as deletion-only words', () => {
    const draft = annotateWordDiff(
      richText('Only remains.'),
      richText('Only old words remains.'),
    )

    expect(render(draft)).toContain(
      'Only <del>old</del> <del>words</del> remains.',
    )
  })

  it('keeps lexical text formatting around the diff markup', () => {
    const draft = annotateWordDiff(
      richText('Alpha new omega.', 1),
      richText('Alpha old omega.', 1),
    )

    expect(render(draft)).toContain(
      '<strong>Alpha <del>old</del> <ins>new</ins> omega.</strong>',
    )
  })

  it('leaves an identical draft unmarked', () => {
    const draft = annotateWordDiff(
      richText('Alpha omega.'),
      richText('Alpha omega.'),
    )
    const html = render(draft)

    expect(html).not.toContain('<ins>')
    expect(html).not.toContain('<del>')
  })

  it('does not annotate a published document', async () => {
    const doc = {
      content: richText('Alpha omega.'),
      id: 1,
      _status: 'published',
    }

    await expect(
      withPublishedWordDiff('pages', doc, ['content']),
    ).resolves.toBe(doc)
  })

  it('does not annotate a draft without a published version', async () => {
    const doc = {
      content: richText('Alpha omega.'),
      id: 99999999,
      _status: 'draft',
    }

    await expect(
      withPublishedWordDiff('pages', doc, ['content']),
    ).resolves.toBe(doc)
  })

  it('leaves content without diff annotations unmarked', () => {
    const html = render(richText('Alpha omega.'))

    expect(html).not.toContain('<ins>')
    expect(html).not.toContain('<del>')
  })
})
