export const internalImageOptimizerUrl = ({
  quality = 75,
  sourceUrl,
  width,
}: {
  quality?: number
  sourceUrl: string
  width: number
}) => {
  const url = new URL(`http://127.0.0.1:${process.env.PORT || '3000'}/_next/image`)
  url.searchParams.set('url', sourceUrl)
  url.searchParams.set('w', String(width))
  url.searchParams.set('q', String(quality))
  return url
}
