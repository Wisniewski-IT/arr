import React from 'react'

import { fluidImageDescriptor } from '@/lib/media'
import type { Media } from '@/payload-types'
import type { TableOfContentsItem } from '@/components/molecules'

import {
  Avatar,
  Badge,
  Blockquote,
  Button,
  ColorSwatch,
  Divider,
  Fab,
  Heading,
  Icon,
  IconButton as M3IconButton,
  Img,
  Input,
  Label,
  Link,
  Paragraph,
  Progress,
  Quote,
  RangeSlider,
  Select,
  Skeleton,
  Slider,
  Spacer,
  Spinner,
  Textarea,
  TypePreview,
} from '@/components/atoms'
import {
  Accordion,
  Alert,
  Breadcrumb,
  ButtonGroup,
  Checkbox,
  CheckboxGroup,
  Dropdown,
  FabMenu,
  Figure,
  IconBox,
  InfoText,
  InputGroup,
  MediaObject,
  NavList,
  Pagination,
  Pill,
  Radio,
  RadioGroup,
  SearchField,
  SegmentedButton,
  SegmentedButtonSet,
  SplitButton,
  TableOfContents,
  Tabs,
  TagInput,
  TextBlock,
  Toast,
  Toggle,
  Toolbar,
  UserMenu,
} from '@/components/molecules'
import {
  BadgeGroup,
  BlueprintPanel,
  CardGrid,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  ChatBubble,
  DashboardWidget,
  DataTable,
  DatePicker,
  FilterBar,
  FormField,
  FormSection,
  Gear,
  ItemList,
  LeadSection,
  ListItem,
  LoginForm,
  NavigationBar,
  NavigationRail,
  NotificationList,
  OnboardingStep,
  PressureGauge,
  PricingCard,
  RichTooltip,
  Sidebar,
  SlideDeck,
  TimePicker,
  Timeline,
  Tooltip,
} from '@/components/organisms'

import { DrawerDemo } from './drawer-demo'
import { ModalDemo } from './modal-demo'
import { ChipsDemo } from './chip-demo'
import { SearchDemo } from './search-demo'
import { ComponentPreview } from './component-preview'
import { ComponentPreviewObserver } from './component-preview-observer.client'

type PreviewComponentType = 'Atom' | 'Molecule' | 'Organism'
type PreviewTransparency = 'nested'

type PreviewMeta = {
  componentType: PreviewComponentType
  details?: string
  inline?: boolean
  name: string
  transparent?: PreviewTransparency
}

type PreviewRegistration = [
  unknown,
  PreviewComponentType,
  string,
  boolean?,
  PreviewTransparency?,
  string?,
]

const previewMeta = new Map<unknown, PreviewMeta>()

const previewRegistrations: PreviewRegistration[] = [
  [Avatar, 'Atom', 'Avatar', true],
  [Badge, 'Atom', 'Badge', true],
  [Blockquote, 'Atom', 'Blockquote'],
  [Button, 'Atom', 'Button', true],
  [ColorSwatch, 'Atom', 'ColorSwatch', true],
  [Divider, 'Atom', 'Divider'],
  [Fab, 'Atom', 'Fab', true],
  [Heading, 'Atom', 'Heading'],
  [Icon, 'Atom', 'Icon', true],
  [M3IconButton, 'Atom', 'M3 IconButton', true],
  [Img, 'Atom', 'Image', true],
  [Input, 'Atom', 'Input', true],
  [Label, 'Atom', 'Label', true],
  [Link, 'Atom', 'Link', true],
  [Paragraph, 'Atom', 'Paragraph', false, 'nested'],
  [Progress, 'Atom', 'Progress', true],
  [Quote, 'Atom', 'Quote', true],
  [RangeSlider, 'Atom', 'RangeSlider'],
  [Select, 'Atom', 'Select', true],
  [Skeleton, 'Atom', 'Skeleton'],
  [Slider, 'Atom', 'Slider'],
  [Spacer, 'Atom', 'Spacer'],
  [Spinner, 'Atom', 'Spinner', true],
  [Textarea, 'Atom', 'Textarea', true],
  [TypePreview, 'Atom', 'TypePreview'],
  [Accordion, 'Molecule', 'Accordion'],
  [Alert, 'Molecule', 'Alert'],
  [Breadcrumb, 'Molecule', 'Breadcrumb'],
  [ButtonGroup, 'Molecule', 'ButtonGroup'],
  [Checkbox, 'Molecule', 'Checkbox', true],
  [CheckboxGroup, 'Molecule', 'CheckboxGroup'],
  [Dropdown, 'Molecule', 'Dropdown'],
  [FabMenu, 'Molecule', 'FabMenu'],
  [Figure, 'Molecule', 'Figure'],
  [IconBox, 'Molecule', 'IconBox', true],
  [InfoText, 'Molecule', 'InfoText'],
  [InputGroup, 'Molecule', 'InputGroup'],
  [MediaObject, 'Molecule', 'MediaObject'],
  [NavList, 'Molecule', 'NavList'],
  [Pagination, 'Molecule', 'Pagination'],
  [Pill, 'Molecule', 'Pill', true],
  [Radio, 'Molecule', 'Radio', true],
  [RadioGroup, 'Molecule', 'RadioGroup'],
  [SearchField, 'Molecule', 'SearchField'],
  [SegmentedButton, 'Molecule', 'SegmentedButton', true],
  [SegmentedButtonSet, 'Molecule', 'SegmentedButtonSet'],
  [SplitButton, 'Molecule', 'SplitButton', true],
  [TableOfContents, 'Molecule', 'TableOfContents'],
  [Tabs, 'Molecule', 'Tabs'],
  [TagInput, 'Molecule', 'TagInput'],
  [TextBlock, 'Molecule', 'TextBlock'],
  [Toast, 'Molecule', 'Toast'],
  [Toggle, 'Molecule', 'Toggle', true],
  [Toolbar, 'Molecule', 'Toolbar'],
  [UserMenu, 'Molecule', 'UserMenu'],
  [BadgeGroup, 'Organism', 'BadgeGroup'],
  [BlueprintPanel, 'Organism', 'BlueprintPanel'],
  [CardGrid, 'Organism', 'CardGrid'],
  [Carousel, 'Organism', 'Carousel'],
  [ChatBubble, 'Organism', 'ChatBubble'],
  [DashboardWidget, 'Organism', 'DashboardWidget'],
  [DataTable, 'Organism', 'DataTable'],
  [DatePicker, 'Organism', 'DatePicker'],
  [FilterBar, 'Organism', 'FilterBar'],
  [FormField, 'Organism', 'FormField'],
  [FormSection, 'Organism', 'FormSection'],
  [Gear, 'Organism', 'Gear', true],
  [ItemList, 'Organism', 'ItemList', false, 'nested'],
  [LeadSection, 'Organism', 'LeadSection'],
  [ListItem, 'Organism', 'ListItem'],
  [LoginForm, 'Organism', 'LoginForm'],
  [NavigationBar, 'Organism', 'NavigationBar'],
  [NavigationRail, 'Organism', 'NavigationRail'],
  [NotificationList, 'Organism', 'NotificationList'],
  [OnboardingStep, 'Organism', 'OnboardingStep'],
  [PressureGauge, 'Organism', 'PressureGauge'],
  [PricingCard, 'Organism', 'PricingCard'],
  [RichTooltip, 'Organism', 'RichTooltip', true],
  [Sidebar, 'Organism', 'Sidebar'],
  [SlideDeck, 'Organism', 'SlideDeck'],
  [TimePicker, 'Organism', 'TimePicker'],
  [Timeline, 'Organism', 'Timeline'],
  [Tooltip, 'Organism', 'Tooltip', true],
  [ModalDemo, 'Organism', 'Modal', false, undefined, 'controlled dialog demo'],
  [DrawerDemo, 'Organism', 'Drawer', false, undefined, 'controlled drawer demo'],
  [ChipsDemo, 'Molecule', 'Chip set', false, undefined, 'interactive chip-state demo'],
  [SearchDemo, 'Organism', 'SearchView', false, undefined, 'controlled search-view demo'],
]

for (const [component, componentType, name, inline, transparent, details] of previewRegistrations) {
  previewMeta.set(component, {
    componentType,
    details,
    inline,
    name,
    transparent,
  })
}

const VARIANT_PROPS = [
  'variant',
  'size',
  'tone',
  'mode',
  'layout',
  'orientation',
  'position',
  'align',
  'side',
  'status',
  'type',
  'level',
]

const VARIANT_LABELS: Record<string, string> = {
  lg: 'large',
  sm: 'small',
}

const DETAIL_FLAGS: [string, string][] = [
  ['active', 'active'],
  ['defaultChecked', 'initially checked'],
  ['disabled', 'disabled'],
  ['dismissible', 'dismissible'],
  ['extended', 'extended'],
  ['featured', 'featured'],
  ['indeterminate', 'indeterminate'],
  ['loading', 'loading'],
  ['multi', 'multi-select'],
  ['own', 'own-message'],
  ['required', 'required'],
  ['reverse', 'reverse'],
  ['selected', 'selected'],
  ['toggle', 'toggle'],
]

const previewName = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/\s+/g, '-')
    .toLowerCase()

const asRecord = (value: unknown) =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {}

const primitiveProp = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : undefined

const previewVariant = (props: Record<string, unknown>) => {
  const parts = VARIANT_PROPS.map((prop) => {
    const value = primitiveProp(props[prop])
    return value ? (VARIANT_LABELS[value] ?? value) : undefined
  }).filter(Boolean)
  return parts.length ? parts.join(' · ') : 'default'
}

const previewDetails = (meta: PreviewMeta, props: Record<string, unknown>) => {
  const details = DETAIL_FLAGS.flatMap(([prop, label]) => (props[prop] === true ? [label] : []))
  for (const prop of ['items', 'options', 'rows', 'columns']) {
    const value = props[prop]
    if (Array.isArray(value)) {
      details.push(`${value.length} ${prop}`)
    }
  }
  if (typeof props.href === 'string') {
    details.push(props.href.startsWith('#') ? 'fragment link fixture' : `href ${props.href}`)
  }
  if (meta.details) {
    details.push(meta.details)
  }
  return details.length ? details.join(' · ') : undefined
}

const hasPreviewComponent = (node: React.ReactNode): boolean => {
  if (Array.isArray(node)) {
    return node.some(hasPreviewComponent)
  }
  if (!React.isValidElement(node)) {
    return false
  }
  if (previewMeta.has(node.type)) {
    return true
  }
  return hasPreviewComponent(asRecord(node.props).children as React.ReactNode)
}

const decoratePreviewNode = (node: React.ReactNode): React.ReactNode => {
  if (Array.isArray(node)) {
    return node.map((child, index) => {
      const decorated = decoratePreviewNode(child)
      return React.isValidElement(decorated) && decorated.key === null
        ? React.cloneElement(decorated as React.ReactElement<Record<string, unknown>>, {
            key: index,
          })
        : decorated
    })
  }
  if (!React.isValidElement(node)) {
    return node
  }

  const props = asRecord(node.props)
  const children = props.children as React.ReactNode
  const meta = previewMeta.get(node.type)
  if (meta) {
    if (
      meta.name === 'Heading' &&
      typeof children === 'string' &&
      !children.startsWith('Heading ')
    ) {
      return node
    }
    const transparent = meta.transparent === 'nested' && hasPreviewComponent(children)
    if (!transparent) {
      return (
        <ComponentPreview
          componentType={meta.componentType}
          details={previewDetails(meta, props)}
          inline={meta.inline}
          key={node.key ?? undefined}
          name={previewName(meta.name)}
          variant={previewVariant(props)}
        >
          {node}
        </ComponentPreview>
      )
    }
  }

  if (children === undefined) {
    return node
  }
  return React.cloneElement(
    node as React.ReactElement<{ children?: React.ReactNode }>,
    undefined,
    decoratePreviewNode(children),
  )
}

export type ShowcaseSection = 'atoms' | 'molecules' | 'organisms'

const showcaseAnchor = (section: ShowcaseSection, label: string) => {
  const slug = label
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `styleguide-${section}-${slug}`
}

const showcaseSectionLabel = (node: React.ReactNode) => {
  if (!React.isValidElement(node) || node.type !== Heading) {
    return undefined
  }
  const props = asRecord(node.props)
  return props.level === 3 &&
    typeof props.children === 'string' &&
    !props.children.startsWith('Heading ')
    ? props.children
    : undefined
}

const collectShowcaseSectionLabels = (node: React.ReactNode): string[] => {
  if (!React.isValidElement(node)) {
    return []
  }
  return React.Children.toArray(asRecord(node.props).children as React.ReactNode).flatMap(
    (child) => {
      const label = showcaseSectionLabel(child)
      if (label) {
        return [label]
      }
      return React.isValidElement(child) && child.type === React.Fragment
        ? collectShowcaseSectionLabels(child)
        : []
    },
  )
}

const insertSectionDividers = (
  node: React.ReactNode,
  componentDividers = false,
  section?: ShowcaseSection,
) => {
  if (!React.isValidElement(node)) {
    return node
  }
  const children = React.Children.toArray(asRecord(node.props).children as React.ReactNode)
  let sectionSeen = false
  let lastPreviewName: string | undefined
  const divided: React.ReactNode[] = []
  children.forEach((child, index) => {
    const props = React.isValidElement(child) ? asRecord(child.props) : {}
    const sectionLabel = showcaseSectionLabel(child)
    const isSection = sectionLabel !== undefined
    const isPreview = React.isValidElement(child) && child.type === ComponentPreview
    const currentPreviewName = isPreview && typeof props.name === 'string' ? props.name : undefined
    if (isSection && sectionSeen) {
      divided.push(<Divider key={`section-divider-${index}`} />)
    } else if (
      componentDividers &&
      currentPreviewName &&
      lastPreviewName &&
      currentPreviewName !== lastPreviewName
    ) {
      divided.push(<Divider key={`component-divider-${index}`} />)
    }
    divided.push(
      sectionLabel && section && React.isValidElement(child)
        ? React.cloneElement(child as React.ReactElement<Record<string, unknown>>, {
            id: showcaseAnchor(section, sectionLabel),
          })
        : child,
    )
    if (isSection) {
      sectionSeen = true
      lastPreviewName = undefined
    } else {
      lastPreviewName = currentPreviewName
    }
  })
  return <>{divided}</>
}

const decoratePreviewTree = (
  node: React.ReactNode,
  sectionDividers = false,
  componentDividers = false,
  section?: ShowcaseSection,
) => {
  const decorated = decoratePreviewNode(node)
  return (
    <>
      <ComponentPreviewObserver />
      {sectionDividers
        ? insertSectionDividers(decorated, componentDividers, section)
        : decorated}
    </>
  )
}

type ShowcaseProps = {
  media?: Media | null
  previews?: boolean
}


// Renders every atom/molecule/organism with fixture props — shared by the
// dev-only /components route and the `showcase` template (demo site).
// `media` is an optional fixture (usually the theme logo).
// The three showcase sections, splittable so the styleguide can put each
// on its own sub-page; ComponentShowcase composes all three for the
// dev-only /components route and the showcase template.
const renderShowcaseAtoms = (media?: Media | null) => (
  <>
    <Heading level={2}>Atoms</Heading>

    <Heading level={3}>Text</Heading>
    <Heading level={2}>Heading 2</Heading>
    <Heading level={3}>Heading 3</Heading>
    <Heading level={4}>Heading 4</Heading>
    <Paragraph>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
      eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim
      ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut
      aliquip ex ea commodo consequat.
    </Paragraph>
    <Paragraph>
      Badge: <Badge>Neu</Badge> <Badge>SEO</Badge>
    </Paragraph>
    <Paragraph>
      Inline quote: <Quote>tokens are data, not code</Quote> inside the
      paragraph flow.
    </Paragraph>
    <Blockquote cite="arr design docs">
      <Paragraph>
        Design tokens are data, not code — the same template renders
        correctly for every site because each site pushes its own theme.
      </Paragraph>
    </Blockquote>

    <Heading level={3}>Button</Heading>
    <div className="page-actions">
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button size="sm" variant="secondary">
        Small
      </Button>
      <Button size="lg" variant="primary">
        Large
      </Button>
      <Button loading variant="primary">
        Loading
      </Button>
      <Button disabled>Disabled</Button>
      <Button href="#home" variant="primary">
        Link-Button
      </Button>
    </div>

    <Heading level={3}>Button with icon</Heading>
    <div className="page-actions">
      <Button icon="check" variant="primary">
        Speichern
      </Button>
      <Button icon="external" iconPosition="right" variant="secondary">
        Exportieren
      </Button>
      <Button href="#elemente" icon="external">
        Weiter
      </Button>
    </div>

    <Heading level={3}>Ghosted button (unpadded, transparent)</Heading>
    <div className="page-actions">
      <Button icon="download" trailingIcon="arrow-right" variant="ghost">
        Exportieren
      </Button>
      <Button trailingIcon="arrow-right" variant="ghost">
        Mehr erfahren
      </Button>
      <Button href="#elemente" icon="external" variant="ghost">
        Dokumentation
      </Button>
    </div>

    <Heading level={3}>Link</Heading>
    <Paragraph>
      <Link href="#home">Internal link</Link> ·{' '}
      <Link href="#external-link">External link</Link>
    </Paragraph>

    <Heading level={3}>Icon</Heading>
    <Paragraph>
      <Icon name="menu" /> menu · <Icon name="close" /> close ·{' '}
      <Icon name="external" /> external · <Icon name="check" /> check ·{' '}
      <Icon name="info" /> info
    </Paragraph>

    <Heading level={3}>Input / Textarea / Select / Label</Heading>
    <Paragraph>
      <Input aria-label="Demo" placeholder="input demo" />
    </Paragraph>
    <Paragraph>
      <Textarea aria-label="Textarea" placeholder="textarea demo" />
    </Paragraph>
    <Paragraph>
      <Select aria-label="Select" defaultValue="">
        <option disabled value="">
          Option wählen …
        </option>
        <option value="a">Option A</option>
        <option value="b">Option B</option>
      </Select>{' '}
      <Label htmlFor="demo-label" required>
        Label
      </Label>{' '}
      <Input id="demo-label" placeholder="labeled input" />
    </Paragraph>

    <Heading level={3}>Avatar / Progress / Spinner / Skeleton</Heading>
    <Paragraph>
      <Avatar name="Max Mustermann" /> <Avatar name="Anna Beispiel" size="sm" />{' '}
      <Avatar name="Team WIT" size="lg" /> <Spinner /> <Spinner label="Lädt Daten" />
    </Paragraph>
    <Paragraph>
      <Progress max={100} value={40} />
    </Paragraph>
    <Skeleton lines={3} />

    <Heading level={3}>Divider / Spacer</Heading>
    <Paragraph>Text über der Trennlinie.</Paragraph>
    <Divider />
    <Paragraph>Text darunter; danach Spacer sm/md/lg:</Paragraph>
    <Spacer size="sm" />
    <Spacer />
    <Spacer size="lg" />

    <Heading level={3}>ColorSwatch / TypePreview</Heading>
    <Paragraph>
      <ColorSwatch token="component-fill-component-fill-primary" />{' '}
      <ColorSwatch token="component-fill-component-fill-negative-soft" />
    </Paragraph>
    <TypePreview
      sample="Ag — Überschrift"
      size="typography-size-lg-2x"
      weight="typography-weight-semi-bold"
    />

    <Heading level={3}>Image</Heading>
    {media?.url ? (
      <Paragraph>
        <Img alt={media.alt} style={{ maxWidth: '12rem' }} {...fluidImageDescriptor(media, 'showcase-image')} />
      </Paragraph>
    ) : (
      <Paragraph>No media fixture (push a theme logo first).</Paragraph>
    )}
  </>
)

export const ShowcaseAtoms = ({ media, previews = false }: ShowcaseProps) => {
  const content = renderShowcaseAtoms(media)
  return previews ? decoratePreviewTree(content, true, true, 'atoms') : content
}

const renderShowcaseMolecules = (media?: Media | null) => (
  <>
    <Heading level={2}>Molecules</Heading>

    <Heading level={3}>NavList</Heading>
    <NavList
      items={[
        { children: [], label: 'Start', path: '#start' },
        {
          children: [
            { children: [], label: 'Unterseite', path: '#unterseite' },
          ],
          label: 'Bereich',
          path: '#bereich',
        },
      ]}
    />

    <Heading level={3}>TextBlock</Heading>
    <TextBlock
      eyebrow="Eyebrow"
      lead="Lead-Absatz unter der Überschrift — kurzer Einleitungstext."
      title="TextBlock-Titel"
    >
      <p>Body-Inhalt mit weiterem Text.</p>
    </TextBlock>
    <TextBlock
      align="center"
      eyebrow="Zentriert"
      lead="Zentrierte Variante für Section-Intros."
      title="Zentrierter TextBlock"
    />

    <Heading level={3}>IconBox</Heading>
    <Paragraph>
      <IconBox name="info" /> <IconBox name="check" />{' '}
      <IconBox name="external" variant="outline" />{' '}
      <IconBox name="menu" variant="outline" />
    </Paragraph>

    <Heading level={3}>InfoText</Heading>
    <InfoText>Hinweiszeile mit Icon links und Text rechts.</InfoText>
    <InfoText icon="check">Bestätigung mit anderem Icon.</InfoText>

    <Heading level={3}>Pill</Heading>
    <Paragraph>
      <Pill>Tag</Pill> <Pill icon="check">Verifiziert</Pill>{' '}
      <Pill href="#elemente">Kategorie-Link</Pill>
    </Paragraph>

    <Heading level={3}>Toggle</Heading>
    <Paragraph>
      <Toggle label="Aus" /> <Toggle defaultChecked label="An" />{' '}
      <Toggle disabled label="Deaktiviert" />
    </Paragraph>

    <Heading level={3}>Checkbox</Heading>
    <Paragraph>
      <Checkbox label="Option A" /> <Checkbox defaultChecked label="Option B" />{' '}
      <Checkbox disabled label="Deaktiviert" />
    </Paragraph>

    <Heading level={3}>Radio / ChoiceGroup</Heading>
    <Paragraph>
      <Radio label="Monatlich" name="billing" value="monthly" />{' '}
      <Radio defaultChecked label="Jährlich" name="billing" value="yearly" />
    </Paragraph>
    <RadioGroup
      hint="Eine Option wählbar."
      label="Kontaktweg"
      name="contact"
      options={[
        { label: 'E-Mail', value: 'email' },
        { label: 'Telefon', value: 'phone' },
        { label: 'Post', value: 'post' },
      ]}
      values={['email']}
    />
    <CheckboxGroup
      hint="Mehrfachauswahl möglich."
      label="Benachrichtigungen"
      name="notifications"
      options={[
        { label: 'Newsletter', value: 'news' },
        { label: 'Produktupdates', value: 'updates' },
        { disabled: true, label: 'SMS (demnächst)', value: 'sms' },
      ]}
      values={['news']}
    />

    <Heading level={3}>SearchField / InputGroup / ButtonGroup</Heading>
    <div className="page-actions">
      <SearchField />
    </div>
    <div className="page-actions">
      <InputGroup placeholder="benutzername" suffix="@witconsult.de" />
      <InputGroup placeholder="0,00" prefix="€" />
    </div>
    <ButtonGroup
      items={[
        { label: 'Abbrechen' },
        { label: 'Speichern', variant: 'primary' },
      ]}
      label="Aktionen"
    />

    <Heading level={3}>TagInput</Heading>
    <TagInput name="tags" tags={['SEO', 'Content']} />

    <Heading level={3}>MediaObject</Heading>
    {media?.url ? (
      <MediaObject
        actions={
          <ButtonGroup items={[{ label: 'Profil', variant: 'secondary' }]} />
        }
        media={media}
        mediaAlt="Logo"
        title="Media Object"
      >
        <p>Bild links, Titel und Text rechts, optionale Aktionen.</p>
      </MediaObject>
    ) : (
      <Paragraph>No media fixture (push a theme logo first).</Paragraph>
    )}

    <Heading level={3}>Alert / Toast</Heading>
    <Alert tone="info">Info-Meldung mit Icon.</Alert>
    <Alert dismissible tone="positive">
      Erfolg — schließbar.
    </Alert>
    <Alert tone="warning">Warnung ohne Schließen-Button.</Alert>
    <Alert dismissible tone="negative">
      Fehler-Meldung.
    </Alert>
    <Toast duration={8000} tone="info">
      Toast — fixed unten rechts, schließt nach 8 s.
    </Toast>

    <Heading level={3}>Pagination / Breadcrumb</Heading>
    <Pagination current={2} hrefFor={(page) => `#seite-${page}`} total={5} />
    <Breadcrumb
      items={[
        { label: 'Start', path: '#start' },
        { label: 'Bereich', path: '#bereich' },
        { label: 'Unterseite' },
      ]}
    />

    <Heading level={3}>TableOfContents</Heading>
    <TableOfContents
      items={[
        { href: '#table-of-contents-demo-overview', label: 'Overview' },
        { href: '#table-of-contents-demo-start', label: 'Before you start' },
        { href: '#table-of-contents-demo-connecting', label: 'Connecting' },
        {
          href: '#table-of-contents-demo-custom-connector',
          label: 'Custom connector',
          level: 3,
        },
        {
          href: '#table-of-contents-demo-troubleshooting',
          label: 'Troubleshooting',
        },
      ]}
    />
    <Heading id="table-of-contents-demo-overview" level={4}>
      Overview
    </Heading>
    <Paragraph>
      The fragment links above target these fixture sections, so scrolling
      the styleguide updates the current entry in the navigation rail.
    </Paragraph>
    <Heading id="table-of-contents-demo-start" level={4}>
      Before you start
    </Heading>
    <Paragraph>
      Fixture content keeps the navigation on the page while giving the
      intersection observer real headings to track.
    </Paragraph>
    <Heading id="table-of-contents-demo-connecting" level={4}>
      Connecting
    </Heading>
    <Paragraph>
      Level-two entries align with the rail edge; level-three entries use
      the nested indentation shown below.
    </Paragraph>
    <Heading id="table-of-contents-demo-custom-connector" level={4}>
      Custom connector
    </Heading>
    <Paragraph>
      This nested fixture entry demonstrates the indented hierarchy state.
    </Paragraph>
    <Heading id="table-of-contents-demo-troubleshooting" level={4}>
      Troubleshooting
    </Heading>
    <Paragraph>
      After one viewport of scrolling, the back-to-top control becomes
      visible and returns to the top of the page.
    </Paragraph>

    <Heading level={3}>Tabs / Accordion</Heading>
    <Tabs
      items={[
        { content: <p>Inhalt des ersten Tabs.</p>, label: 'Tab eins' },
        {
          content: <p>Inhalt mit Icon-Tab.</p>,
          icon: 'info',
          label: 'Tab zwei',
        },
      ]}
    />
    <Accordion
      items={[
        { content: <p>Antwort auf Frage eins.</p>, title: 'Frage eins' },
        { content: <p>Antwort auf Frage zwei.</p>, title: 'Frage zwei' },
      ]}
    />

    <Heading level={3}>Dropdown / UserMenu</Heading>
    <div className="page-actions">
      <Dropdown
        items={[
          { href: '#elemente', label: 'Eintrag eins' },
          { href: '#bereich', label: 'Eintrag zwei' },
        ]}
        label="Menü öffnen"
      />
      <UserMenu
        badge="Admin"
        items={[
          { href: '#profil', label: 'Profil' },
          { href: '#einstellungen', label: 'Einstellungen' },
          { href: '#logout', label: 'Abmelden' },
        ]}
        name="Max Mustermann"
        role="Redakteur"
      />
    </div>

    <Heading level={3}>Figure</Heading>
    {media ? (
      <Figure media={{ ...media, caption: 'Figure caption (theme logo)' }} />
    ) : (
      <Paragraph>No media fixture (push a theme logo first).</Paragraph>
    )}
  </>
)

export const ShowcaseMolecules = ({ media, previews = false }: ShowcaseProps) => {
  const content = renderShowcaseMolecules(media)
  return previews ? decoratePreviewTree(content, true, false, 'molecules') : content
}

const renderShowcaseOrganisms = (media?: Media | null) => (
  <>
    <Heading level={2}>Organisms</Heading>

    <Heading level={3}>CardGrid</Heading>
    <CardGrid
      items={[
        {
          description: 'Karte mit IconBox, Titel, Text und Link.',
          href: '#elemente',
          icon: 'info',
          title: 'Karte eins',
        },
        {
          description: 'Karte ohne Link.',
          icon: 'check',
          title: 'Karte zwei',
        },
        {
          description: 'Karte ohne Icon.',
          title: 'Karte drei',
        },
        {
          badge: 'Neu',
          description: 'Karte mit Badge und Media-Header.',
          media,
          mediaAlt: 'Logo',
          title: 'Karte vier',
        },
      ]}
    />

    <Heading level={3}>FormField</Heading>
    <FormField
      hint="Wird nur für Rückfragen verwendet."
      label="E-Mail"
      name="email"
      placeholder="name@beispiel.de"
      type="email"
    />
    <FormField
      error="Pflichtfeld — bitte ausfüllen."
      label="Name"
      name="name"
      required
    />

    <Heading level={3}>BadgeGroup</Heading>
    <BadgeGroup
      items={[
        { label: 'SEO' },
        { icon: 'check', label: 'Verifiziert' },
        { href: '#elemente', label: 'Kategorie' },
      ]}
      label="Themen:"
    />

    <Heading level={3}>ListItem</Heading>
    <ItemList>
      <ListItem
        description="Mit IconBox und Beschreibung"
        icon="info"
        title="Einfacher Eintrag"
      />
      <ListItem
        description="Titel ist verlinkt"
        href="#elemente"
        icon="external"
        title="Link-Eintrag"
      />
      <ListItem
        action={<Toggle label="Aktiv" />}
        icon="check"
        title="Eintrag mit Toggle-Action"
      />
    </ItemList>

    <Heading level={3}>LeadSection</Heading>
    <LeadSection
      actions={[
        { href: '#elemente', label: 'Mehr erfahren', variant: 'primary' },
        { href: '#bereich', icon: 'external', label: 'Kontakt' },
      ]}
      badges={[{ label: 'SEO' }, { icon: 'check', label: 'Audit' }]}
      eyebrow="Leistungen"
      lead="Mehrzweck-Leadblock mit Badges, TextBlock und Aktionen."
      title="LeadSection-Beispiel"
    />

    <Heading level={3}>Tooltip</Heading>
    <Paragraph>
      Text mit <Tooltip text="Kurzer erklärender Hinweis.">Tooltip</Tooltip>{' '}
      und{' '}
      <Tooltip position="bottom" text="Tooltip unter dem Element.">
        <Button variant="secondary">Button mit Tooltip</Button>
      </Tooltip>
    </Paragraph>

    <Heading level={3}>Modal / Drawer</Heading>
    <div className="page-actions">
      <ModalDemo />
      <DrawerDemo />
    </div>

    <Heading level={3}>DataTable</Heading>
    <DataTable
      columns={[
        { key: 'name', label: 'Seite' },
        { key: 'template', label: 'Template' },
        { key: 'status', label: 'Status' },
        { key: 'updated', label: 'Aktualisiert' },
        { key: 'action', label: 'Aktion' },
      ]}
      rows={[
        {
          action: <Link href="#bearbeiten">Bearbeiten</Link>,
          name: 'Startseite',
          status: <Badge>Aktiv</Badge>,
          template: 'landing',
          updated: '2026-12-01',
        },
        {
          action: <Link href="#bearbeiten">Bearbeiten</Link>,
          name: 'Leistungen',
          status: <Badge>Aktiv</Badge>,
          template: 'features',
          updated: '2026-11-24',
        },
        {
          action: <Link href="#bearbeiten">Bearbeiten</Link>,
          name: 'Karriere',
          status: 'Entwurf',
          template: 'jobs-list',
          updated: '2026-11-30',
        },
        {
          action: <Link href="#bearbeiten">Bearbeiten</Link>,
          name: 'Kontakt',
          status: <Badge>Aktiv</Badge>,
          template: 'contact',
          updated: '2026-10-18',
        },
        {
          action: <Link href="#bearbeiten">Bearbeiten</Link>,
          name: 'Styleguide',
          status: 'Entwurf',
          template: 'styleguide',
          updated: '2026-12-08',
        },
      ]}
    />

    <Heading level={3}>Sidebar</Heading>
    <Sidebar
      sections={[
        {
          items: [
            { children: [], label: 'Start', path: '#start' },
            { children: [], label: 'Bereich', path: '#bereich' },
          ],
          title: 'Hauptmenü',
        },
        {
          items: [{ children: [], label: 'Einstellungen', path: '#einstellungen' }],
          title: 'Verwaltung',
        },
      ]}
    />

    <Heading level={3}>DashboardWidget</Heading>
    <DashboardWidget
      actions={<Link href="#details">Details</Link>}
      footer="Aktualisiert vor 5 Minuten"
      title="Aufrufe"
    >
      <Paragraph>
        <strong>1.234</strong> Aufrufe diese Woche
      </Paragraph>
    </DashboardWidget>

    <Heading level={3}>ChatBubble / Kommentar</Heading>
    <ChatBubble
      author="Anna Beispiel"
      text="Könnten wir das morgen besprechen?"
      time="09:41"
    />
    <ChatBubble
      actions={
        <ButtonGroup
          items={[
            { label: 'Antworten', variant: 'secondary' },
            { label: 'Bearbeiten', variant: 'ghost' },
          ]}
        />
      }
      author="Max Mustermann"
      own
      text="Klar, gerne — wie wäre es um 14 Uhr?"
      time="09:43"
    />

    <Heading level={3}>NotificationList</Heading>
    <NotificationList
      items={[
        { text: 'Backup abgeschlossen', time: 'vor 1 Std.', tone: 'positive' },
        { text: 'Neue Anmeldung', time: 'vor 2 Std.', tone: 'info' },
        { text: 'Speicher fast voll', time: 'gestern', tone: 'warning' },
      ]}
    />

    <Heading level={3}>FilterBar</Heading>
    <FilterBar
      buttons={[{ label: 'Zurücksetzen', variant: 'secondary' }]}
      searchPlaceholder="Suchen …"
      selects={[
        {
          name: 'status',
          options: [
            { label: 'Aktiv', value: 'aktiv' },
            { label: 'Entwurf', value: 'entwurf' },
          ],
          placeholder: 'Status',
        },
      ]}
    />

    <Heading level={3}>OnboardingStep</Heading>
    <OnboardingStep
      actions={[
        { href: '#weiter', label: 'Weiter', variant: 'primary' },
        { label: 'Überspringen', variant: 'secondary' },
      ]}
      lead="Kurze Erklärung zu diesem Schritt."
      media={media}
      step={2}
      title="Profil einrichten"
      total={4}
    />

    <Heading level={3}>PricingCard</Heading>
    <div className="page-actions">
      <PricingCard
        cta={{ href: '#kontakt', label: 'Anfragen' }}
        features={['Basis-Analyse', 'Monatsreport', 'E-Mail-Support']}
        name="Basis"
        period="/ Monat"
        price="499 €"
      />
      <PricingCard
        badge="Beliebt"
        cta={{ href: '#kontakt', label: 'Anfragen' }}
        features={[
          'Alles aus Basis',
          'Wöchentliches Reporting',
          'Persönlicher Ansprechpartner',
        ]}
        name="Pro"
        period="/ Monat"
        price="999 €"
      />
    </div>

    <Heading level={3}>Timeline</Heading>
    <Timeline
      items={[
        {
          description: 'Projektantrag eingereicht',
          status: 'done',
          title: 'Anfrage',
        },
        {
          description: 'Angebot erstellt und versendet',
          status: 'current',
          title: 'Angebot',
        },
        { description: 'Kick-off Termin', title: 'Start' },
      ]}
    />

    <Heading level={3}>FormSection</Heading>
    <FormSection
      actions={[
        { label: 'Abbrechen', variant: 'secondary' },
        { label: 'Speichern', variant: 'primary' },
      ]}
      lead="Sektion mehrerer FormFields mit Aktionen."
      title="Kontaktdaten"
    >
      <FormField label="Name" name="demo-name" required />
      <FormField
        as="select"
        label="Anliegen"
        name="demo-topic"
        options={[
          { label: 'Allgemein', value: 'allgemein' },
          { label: 'SEO', value: 'seo' },
        ]}
      />
      <FormField
        as="textarea"
        hint="Max. 500 Zeichen."
        label="Nachricht"
        name="demo-message"
      />
    </FormSection>

    <Heading level={3}>LoginForm</Heading>
    <form method="get">
      <LoginForm
        lead="Melden Sie sich mit Ihrem Konto an."
        links={[{ href: '#passwort-vergessen', label: 'Passwort vergessen?' }]}
      />
    </form>

    <Heading level={3}>Slider / RangeSlider (atom)</Heading>
    <Slider defaultValue={40} />
    <RangeSlider defaultValue={[20, 70]} />

    <Heading level={3}>Fab / M3 IconButton (atom)</Heading>
    <div className="page-actions">
      <Fab aria-label="Hinzufuegen" />
      <Fab aria-label="Bearbeiten" icon="edit" variant="secondary" />
      <Fab aria-label="Favorit" icon="star" size="sm" variant="surface" />
      <Fab extended icon="send" label="Senden" />
      <M3IconButton aria-label="Suche" icon="search" />
      <M3IconButton aria-label="Filter" icon="settings" variant="tonal" />
      <M3IconButton aria-label="Download" icon="download" variant="outlined" />
      <M3IconButton aria-label="Umschalten" icon="star" toggle />
      <M3IconButton aria-label="Suche kompakt" density="compact" icon="search" />
      <span style={{ fontSize: '16px', display: 'inline-flex' }}>
        <M3IconButton aria-label="Weiter kompakt" density="compact" icon="chevron-right" />
      </span>
    </div>

    <Heading level={3}>Progress circular (atom)</Heading>
    <div className="page-actions">
      <Progress value={65} variant="circular" />
      <Progress indeterminate variant="circular" />
      <Progress indeterminate variant="linear" />
    </div>

    <Heading level={3}>Chips / SegmentedButton / SplitButton / Toolbar / FabMenu</Heading>
    <ChipsDemo />
    <SegmentedButtonSet defaultValue="tag">
      <SegmentedButton value="tag">Tag</SegmentedButton>
      <SegmentedButton value="woche">Woche</SegmentedButton>
      <SegmentedButton value="monat">Monat</SegmentedButton>
    </SegmentedButtonSet>
    <SegmentedButtonSet defaultValue={['a']} multi orientation="vertical">
      <SegmentedButton icon="check" value="a">Option A</SegmentedButton>
      <SegmentedButton icon="star" value="b">Option B</SegmentedButton>
    </SegmentedButtonSet>
    <div className="page-actions">
      <SplitButton
        action="Speichern"
        items={[
          { label: 'Als Entwurf speichern' },
          { label: 'Duplizieren' },
          { label: 'Exportieren' },
        ]}
        variant="primary"
      />
      <Toolbar aria-label="Formatierung" variant="docked">
        <M3IconButton aria-label="Bearbeiten" icon="edit" />
        <M3IconButton aria-label="Bild" icon="image" />
        <M3IconButton aria-label="Link" icon="external" />
      </Toolbar>
      <FabMenu
        items={[
          { icon: 'edit', label: 'Bearbeiten' },
          { icon: 'image', label: 'Bild einfuegen' },
          { icon: 'download', label: 'Exportieren' },
        ]}
      />
    </div>

    <Heading level={3}>Tabs secondary</Heading>
    <Tabs
      items={[
        { content: <Paragraph>Erster Tab.</Paragraph>, label: 'Eins' },
        { content: <Paragraph>Zweiter Tab.</Paragraph>, label: 'Zwei' },
      ]}
      variant="secondary"
    />

    <Heading level={3}>Carousel (organism)</Heading>
    <Carousel layout="multiBrowse">
      <CarouselContent>
        {[1, 2, 3, 4, 5].map((n) => (
          <CarouselItem key={n}>
            <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
              Karte {n}
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>

    <Heading level={3}>NavigationRail / NavigationBar (organisms)</Heading>
    <div className="page-actions" style={{ alignItems: 'stretch' }}>
      <NavigationRail
        items={[
          { active: true, icon: 'menu', label: 'Start' },
          { icon: 'search', label: 'Suche' },
          { badge: <Badge>3</Badge>, icon: 'info', label: 'Info' },
        ]}
      />
      <div style={{ flex: 1, alignSelf: 'flex-end' }}>
        <NavigationBar
          items={[
            { active: true, icon: 'menu', label: 'Start' },
            { icon: 'search', label: 'Suche' },
            { badge: <Badge>3</Badge>, icon: 'user', label: 'Konto' },
          ]}
        />
      </div>
    </div>

    <Heading level={3}>RichTooltip / SearchView / Pickers (organisms)</Heading>
    <div className="page-actions">
      <RichTooltip
        actions={<Button size="sm" variant="ghost">Mehr</Button>}
        content="Ein interaktiver Tooltip mit Headline, Text und Aktionen."
        headline="Rich Tooltip"
      >
        <Button variant="secondary">Hover mich</Button>
      </RichTooltip>
      <SearchDemo />
      <DatePicker mode="single" />
      <DatePicker mode="range" placeholder="Zeitraum waehlen" />
      <TimePicker defaultValue="14:30" mode="dial" />
      <TimePicker mode="input" />
    </div>

    <Heading level={3}>Trurl signature (organisms)</Heading>
    <div className="page-actions">
      <BlueprintPanel fig="FIG. 03">
        <Paragraph>Schematic panel with grid paper.</Paragraph>
      </BlueprintPanel>
      <PressureGauge label="Druck" unit="kPa" value={68} />
      <Gear speed={12} style={{ width: 64, height: 64 }} />
      <Gear reverse speed={8} style={{ width: 40, height: 40 }} teeth={14} />
    </div>

    <Heading level={3}>SlideDeck (organism)</Heading>
    <SlideDeck
      markdown={'# SlideDeck\n\n## HedgeDoc slide mode on the website\n\n- `---` next slide, `----` vertical stack\n- Pfeiltasten oder Klick zum Blättern\n\nNote: Speaker notes stay hidden.\n\n---\n\n## Markdown content\n\n**Bold**, *italic*, `code`, [links](#slide-link)\n\n1. ordered\n2. lists\n\n> blockquote\n\n---\n\n## Mermaid\n\n```mermaid\ngraph LR\n  A["HedgeDoc"] --> B["markdownRaw"]\n  B --> C["SlideDeck"]\n  C --> D["reveal.js"]\n```\n\n---\n\n## HTML passthrough\n\n<div style="display:flex; gap:40px; align-items:center; text-align:left;">\n<div>\n\n- raw `<div>`/`<img>`/`<figure>`\n- inline styles work\n\n</div>\n<img src="/api/media/file/wit_logo.svg" height="80" style="border:none; box-shadow:none;">\n</div>\n'}
      options={{
        fontScale: 0.5,
        height: 540,
        theme: 'white',
        transition: 'slide',
        width: 960,
      }}
    />
  </>
)

export const showcaseTocItems = (section: ShowcaseSection): TableOfContentsItem[] => {
  const content =
    section === 'atoms'
      ? renderShowcaseAtoms()
      : section === 'molecules'
        ? renderShowcaseMolecules()
        : renderShowcaseOrganisms()
  return collectShowcaseSectionLabels(content).map((label) => ({
    href: `#${showcaseAnchor(section, label)}`,
    label,
  }))
}

export const ShowcaseOrganisms = ({ media, previews = false }: ShowcaseProps) => {
  const content = renderShowcaseOrganisms(media)
  return previews ? decoratePreviewTree(content, true, false, 'organisms') : content
}

export const ComponentShowcase = ({ media, themeControls }: { media?: Media | null; themeControls?: React.ReactNode }) => (
  <>
    {themeControls ? <div className="showcase-themes">{themeControls}</div> : null}
    <ShowcaseAtoms media={media} />
    <ShowcaseMolecules media={media} />
    <ShowcaseOrganisms media={media} />
  </>
)
