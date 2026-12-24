import { chromium } from '@playwright/test'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 360, height: 800 } })
await page.goto('http://devansible.wit:3000/team/crew', { waitUntil: 'networkidle', timeout: 90000 })
await page.waitForTimeout(1500)
const found = await page.evaluate(() => {
  const out = []
  for (const el of Array.from(document.querySelectorAll('*'))) {
    if (el.textContent?.trim() === '1 Issue' || el.textContent?.trim().startsWith('1 Issue')) {
      if (el.children.length < 4) {
        out.push({
          tag: el.tagName, cls: el.className?.toString().slice(0, 80),
          parentCls: el.parentElement?.className?.toString().slice(0, 80),
          chain: (() => { const c=[]; let n=el; for(let i=0;i<6&&n;i++){c.push(n.className?.toString().split(' ')[0]||n.tagName); n=n.parentElement} return c })(),
        })
      }
    }
  }
  return out.slice(0, 4)
})
console.log(JSON.stringify(found, null, 1))
await browser.close()
