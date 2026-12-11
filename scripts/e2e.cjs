const { chromium } = require('playwright');
// Uso: arranca la app (ADMIN_EMAIL=steven@monetize.test ADMIN_PASSWORD=prueba123 AUTH_SECRET=...) y ejecuta node scripts/e2e.cjs
const B = process.env.E2E_URL || 'http://localhost:3100';
const shots = process.argv[2] || require('os').tmpdir();
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  const step = (s) => console.log('·', s);

  await page.goto(B + '/admin');
  step('redirect to ' + page.url());
  await page.fill('#email', 'steven@monetize.test');
  await page.fill('#password', 'mala');
  await page.click('button[type=submit]');
  await page.waitForSelector('p[role=alert]');
  step('bad pw: ' + (await page.textContent('p[role=alert]')));
  await page.fill('#password', 'prueba123');
  await page.click('button[type=submit]');
  await page.waitForURL(B + '/admin');
  await page.waitForSelector('text=Claude Code desde cero');
  step('logged in, list: ' + (await page.textContent('#res-t')));
  await page.screenshot({ path: shots + '/1-list.png' });

  // search
  await page.fill('#q', 'zzz');
  step('search empty: ' + (await page.isVisible('text=No encontramos ese recurso')));
  await page.fill('#q', 'claude');
  step('search hit: ' + (await page.isVisible('text=Claude Code desde cero')));
  await page.fill('#q', '');

  // copy link
  await page.click('button:has-text("Copiar enlace")');
  step('clipboard: ' + (await page.evaluate(() => navigator.clipboard.readText())));

  // create
  await page.click('nav >> text=Crear recurso');
  await page.waitForURL(B + '/admin/nuevo');
  await page.waitForSelector('h1:has-text("Crear recurso")');
  step('nav without reload ok');
  // save blocked
  await page.click('button:has-text("Guardar recurso")');
  await page.waitForSelector('text=No se puede guardar');
  step('blocked save shows error; info open: ' + (await page.isVisible('#f-kw')));
  await page.fill('#f-kw', 'claude');
  step('kw dup msg: ' + (await page.isVisible('text=Esta palabra clave ya la usa «Claude Code desde cero». Elige otra.')));
  await page.fill('#f-kw', 'agéntes ia');
  step('kw normalized: ' + (await page.inputValue('#f-kw')));
  await page.fill('#f-title', 'Agentes de IA\npara tu negocio');
  step('slug auto: ' + (await page.inputValue('#f-slug')));
  await page.fill('#f-slug', 'claude-code');
  step('slug taken: ' + (await page.isVisible('text=Este enlace ya lo usa')));
  await page.click('button:has-text("Usar claude-code-2")');
  step('slug now: ' + (await page.inputValue('#f-slug')));
  await page.fill('#f-slug', 'agentes-ia');
  step('slug ok: ' + (await page.isVisible('text=Enlace disponible')));
  await page.fill('#f-desc', 'Crea tu primer agente paso a paso.');

  // modules section
  await page.click('button:has-text("Guía por módulos")');
  await page.click('button[aria-label="Editar módulo 1"]');
  await page.fill('[id^=mt-]', 'Primer paso');
  await page.fill('[id^=mb-]', 'Texto del módulo\ncon salto');
  await page.click('button:has-text("Agregar prompt")');
  await page.fill('[id^=pt-]', 'Prompt uno');
  await page.fill('[id^=pb-]', 'x'.repeat(600));
  await page.click('button:has-text("Agregar módulo")');
  await page.fill('[id^=mt-] >> nth=0', 'Segundo paso');
  step('modules: ' + (await page.locator('button[aria-label^="Editar módulo"]').count()));
  await page.click('button[aria-label="Subir módulo"] >> nth=1');
  step('reordered first: ' + (await page.locator('button[aria-label="Editar módulo 1"]').innerText()));

  // whatsapp section
  await page.click('button:has-text("Cierre y botones")');
  step('wa err shown: ' + (await page.isVisible('text=Pega el enlace de invitación')));
  await page.fill('#f-waUrl', 'https://chat.whatsapp.com/abc');
  await page.click('button[aria-label="Mostrar segundo botón de comunidad"]');
  // toggle video off
  await page.click('button[aria-label="Incluir Video"]');
  step('video off note: ' + (await page.locator('text=No aparecerá en la guía.').count()));
  await page.screenshot({ path: shots + '/2-editor.png', fullPage: true });

  // preview interactions
  const pv = page.locator('aside[aria-label="Vista previa"]');
  await pv.locator('button:has-text("Segundo paso")').click();
  await pv.locator('button:has-text("Marcar como completado")').click();
  step('preview pct: ' + (await pv.locator('text=/^\\d+%$/').innerText()));

  // unsaved guard
  await page.click('nav >> text=Mis recursos');
  await page.waitForSelector('text=Tienes cambios sin guardar');
  step('unsaved guard shown');
  await page.click('button:has-text("Seguir editando")');

  // save
  await page.click('button:has-text("Guardar recurso")');
  await page.waitForSelector('button:has-text("Guardado")');
  step('saved, url: ' + page.url());
  await page.screenshot({ path: shots + '/3-saved.png' });

  // edit again & save
  if (!(await page.isVisible('#f-desc'))) await page.click('button:has-text("Información")');
  await page.fill('#f-desc', 'Descripción editada');
  await page.click('button:has-text("Guardar recurso")');
  await page.waitForSelector('button:has-text("Guardado")');
  step('re-saved (update)');

  // public page
  const pub = await ctx.newPage();
  await pub.setViewportSize({ width: 390, height: 844 });
  await pub.goto(B + '/agentes-ia');
  step('public title: ' + (await pub.locator('h1').innerText()).replace(/\n/g, ' / '));
  step('public desc: ' + (await pub.isVisible('text=Descripción editada')));
  step('video hidden: ' + !(await pub.isVisible('text=Se abre en')) );
  step('join hidden at top: ' + !(await pub.isVisible('a.joinbtn')));
  await pub.screenshot({ path: shots + '/4-public-top.png' });
  await pub.mouse.wheel(0, 600);
  await pub.waitForTimeout(500);
  step('header hidden after scroll down: ' + (await pub.evaluate(() => getComputedStyle(document.querySelector('img[alt=Monetize]').parentElement).opacity)));
  await pub.mouse.wheel(0, -200);
  await pub.waitForTimeout(500);
  step('join hidden without link: ' + !(await pub.isVisible('a.joinbtn')));
  await pub.locator('button:has-text("Segundo paso")').click();
  await pub.locator('button:has-text("Marcar como completado")').click();
  await pub.reload();
  step('progress persisted: ' + (await pub.locator('text=/^\\d+%$/').innerText()));
  await pub.locator('button:has-text("Primer paso")').click();
  await pub.locator('button:has-text("Copiar prompt")').click();
  await pub.waitForSelector('text=¡Copiado!');
  step('copied state: true');
  const pbox = await pub.locator('.pbox').first().evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight }));
  step('prompt box wraps (no h-overflow) & scrolls: ' + JSON.stringify(pbox));
  await pub.screenshot({ path: shots + '/5-public-mod.png' });

  // delete
  await page.click('nav >> text=Mis recursos');
  await page.waitForURL(B + '/admin');
  await page.waitForSelector('text=2 recursos');
  await page.click('button[aria-label^="Eliminar Agentes"]');
  await page.waitForSelector('text=¿Eliminar «Agentes de IA para tu negocio»?');
  await page.keyboard.press('Escape');
  step('esc closes modal: ' + !(await page.isVisible('[role=alertdialog]')));
  await page.click('button[aria-label^="Eliminar Agentes"]');
  await page.click('button:has-text("Eliminar recurso")');
  await page.waitForSelector('text=1 recurso');
  step('deleted');
  const r404 = await pub.goto(B + '/agentes-ia');
  step('deleted public status: ' + r404.status());

  // sidebar collapse
  await page.click('button[aria-label="Ocultar barra lateral"]');
  step('rail: ' + (await page.isVisible('button[aria-label="Mostrar barra lateral"]')));
  await page.screenshot({ path: shots + '/6-rail.png' });
  await page.click('button[aria-label="Crear recurso"]');
  step('rail icon expands: ' + (await page.isVisible('button[aria-label="Ocultar barra lateral"]')));

  // logout
  await page.click('button[aria-haspopup=menu]');
  await page.click('[role=menuitem]');
  await page.waitForSelector('text=¿Estás seguro de cerrar sesión?');
  await page.screenshot({ path: shots + '/7-logout.png' });
  await page.click('[role=alertdialog] button:has-text("Cerrar sesión")');
  await page.waitForURL(B + '/login');
  step('logged out');
  console.log('ERRORS', errors);
  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
