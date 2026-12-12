import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = resolve(__dirname, '../screenshots')
mkdirSync(outDir, { recursive: true })

const routes = [
  ['overview', '/'], ['reset', '/reset'], ['retention', '/retention'],
  ['recruitment', '/recruitment'], ['absence', '/absence'], ['pay', '/pay'],
  ['engagement', '/engagement'], ['plan', '/plan'], ['method', '/method'],
]

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: ['--hide-scrollbars', '--force-device-scale-factor=1'],
})

for (const [name, path] of routes) {
  const page = await browser.newPage()
  await page.setViewport({ width: 1680, height: 1000, deviceScaleFactor: 1 })
  await page.goto(`http://localhost:5173${path}`, { waitUntil: 'networkidle0', timeout: 90000 })
  // wait for skeletons/charts to settle
  await new Promise(r => setTimeout(r, 3500))
  const height = await page.evaluate(() => Math.max(
    document.documentElement.scrollHeight,
    document.body.scrollHeight,
  ))
  await page.setViewport({ width: 1680, height: Math.min(height, 16000), deviceScaleFactor: 1 })
  await new Promise(r => setTimeout(r, 800))
  await page.screenshot({ path: resolve(outDir, `${name}.png`), fullPage: false })
  console.log(`${name}: ${height}px`)
  await page.close()
}
await browser.close()
