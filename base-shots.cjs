const { chromium } = require('playwright-core');
const dir = 'C:/Users/User/AppData/Local/Temp/kilo/baseline';
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const routes = { home: '#/', catalog: '#/catalog', product: '#/product/northline-pulse-runner', news: '#/news', contacts: '#/contacts', cart: '#/cart' };
  for (const w of [390, 1280]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    for (const [name, r] of Object.entries(routes)) {
      await p.goto('http://127.0.0.1:5173/' + r, { waitUntil: 'networkidle' });
      await p.waitForTimeout(400);
      await p.screenshot({ path: `${dir}/${name}-${w}.png`, fullPage: true });
    }
    await p.close();
  }
  await b.close();
  console.log('baseline screenshots saved');
})();
