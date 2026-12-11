import { test, expect } from '@playwright/test'
import fs from 'node:fs'
const fields = ['went_well','best_moment','learned_today','went_bad','improve_tomorrow']
const entry = { date:'2026-12-10', mood:'Happy', went_well:'Today I found time for a quiet walk. The small things made the day feel lighter.', best_moment:'Sharing a meal with my family.', learned_today:'Consistency grows from small beginnings.', went_bad:'I let a busy morning rush me.', improve_tomorrow:'Leave a little room to breathe.' }
const token = 'test.' + Buffer.from(JSON.stringify({user_id: 1, username:'Alex'})).toString('base64') + '.test'
const shots = '../design-review/writing-assistant'
fs.mkdirSync(shots, {recursive:true})
async function setup(page, {authenticated=true, entries=[], theme='light'}={}) {
  await page.addInitScript(({authenticated,theme}) => { if(authenticated) sessionStorage.setItem('journal_refresh_token','synthetic-test-token'); localStorage.setItem('journal_theme',theme) }, {authenticated,theme})
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if(url.pathname.includes('/api/token/')) return route.fulfill({json:{access:token,refresh:'synthetic-test-token'}})
    const match = url.pathname.match(/\/journal\/daily-entries\/(\d+)\//)
    if(match) { const found = entries.find(e => String(e.id) === match[1]); return route.fulfill(found ? {json:found} : {status:404,json:{detail:'Not found'}}) }
    if(url.pathname.includes('/journal/daily-entries/')) return route.fulfill({json:entries})
    if(/\/(ambitions|goals|tasks|task-groups)\//.test(url.pathname)) return route.fulfill({json:[]})
    return route.continue()
  })
}
async function openEditor(page) { await page.goto('/app/today'); await expect(page.locator('#field-1')).toBeVisible() }
async function consent(page) { await page.getByRole('button',{name:'Send to AI',exact:true}).click() }
const improve = page => page.getByRole('button',{name:'Improve writing',exact:true}).first()

test('consent, selected payload, diff, replace and undo without save', async ({page}) => {
  await setup(page)
  let requests=0, saves=0
  page.on('request', req => {if(req.url().includes('/daily-entries/') && req.method()!=='GET') saves++})
  await page.route('**/api/v1/journal/improve', async route => {
    requests++
    const payload=route.request().postDataJSON()
    expect(payload.best_moment).toBe('')
    expect(route.request().headers().authorization).toBeUndefined()
    expect(route.request().headers().cookie).toBeUndefined()
    await route.fulfill({json:{...payload,went_well:'Today I deployed my first AI service.'}})
  })
  await openEditor(page)
  await expect(improve(page)).toBeDisabled()
  await page.locator('#field-1').fill('Today i deploy my first AI service.')
  await page.locator('#field-2').fill('Private other paragraph.')
  await improve(page).click();expect(requests).toBe(0);await consent(page)
  await expect(page.getByRole('dialog',{name:'AI writing suggestion'})).toBeVisible()
  await expect(page.locator('#field-1')).toHaveValue('Today i deploy my first AI service.')
  await expect(page.locator('.ai-suggestion ins')).not.toHaveCount(0)
  await page.evaluate(() => document.fonts.ready);await page.waitForTimeout(600);await page.screenshot({path:shots+'/suggestion-desktop.png',fullPage:false})
  await page.getByRole('button',{name:'Replace text',exact:true}).click()
  await expect(page.locator('#field-1')).toHaveValue('Today I deployed my first AI service.')
  await expect(page.locator('#field-2')).toHaveValue('Private other paragraph.')
  await page.getByRole('button',{name:'Undo',exact:true}).click()
  await expect(page.locator('#field-1')).toHaveValue('Today i deploy my first AI service.')
  expect(requests).toBe(1);expect(saves).toBe(0)
})
test('stale response, regeneration, cancellation, unchanged and rejection', async ({page}) => {
  await setup(page)
  let release, count=0
  await page.route('**/api/v1/journal/improve',async route=>{
    count++;const payload=route.request().postDataJSON()
    if(count===1) await new Promise(resolve=>{release=resolve})
    if(count===3) return
    await route.fulfill({json:{...payload,went_well:count===4?payload.went_well:'A polished sentence.'}})
  })
  await openEditor(page);await page.locator('#field-1').fill('Original sentence.');await improve(page).click();await consent(page)
  await expect(page.getByText('Polishing your thoughts…')).toBeVisible()
  await page.locator('#field-1').fill('Newer words that must stay.')
  await expect.poll(()=>Boolean(release)).toBe(true);release()
  await expect(page.getByText('You’ve updated this paragraph', {exact:false})).toBeVisible()
  await expect(page.getByRole('button',{name:'Replace text',exact:true})).toBeDisabled()
  await page.getByRole('button',{name:'Regenerate suggestion'}).click()
  await expect(page.getByRole('button',{name:'Replace text',exact:true})).toBeEnabled()
  await page.getByRole('button',{name:'Keep original'}).click()
  await expect(page.locator('#field-1')).toHaveValue('Newer words that must stay.')
  await improve(page).click();await expect.poll(()=>count).toBe(3);await page.getByRole('button',{name:'Cancel',exact:true}).click()
  await expect(improve(page)).toBeEnabled()
  await improve(page).click();await expect(page.getByText('Your words already read well.',{exact:false})).toBeVisible()
})
test('one full-journal request and stale field excluded from accept all', async ({page})=>{
  await setup(page);let count=0
  await page.route('**/api/v1/journal/improve',route=>{count++;const data=route.request().postDataJSON();return route.fulfill({json:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,fields.includes(k)&&v ? v+' Polished.' : v]))})})
  await openEditor(page)
  for(let i=1;i<=5;i++) await page.locator('#field-'+i).fill('Section '+i)
  await page.getByRole('button',{name:'Improve my journal',exact:true}).click();await consent(page)
  await expect(page.getByText('5 suggestions to review')).toBeVisible()
  await page.keyboard.press('Escape');await page.locator('#field-2').fill('New second section')
  await page.getByRole('button',{name:'Accept all unchanged paragraphs'}).click()
  await expect(page.locator('#field-1')).toHaveValue('Section 1 Polished.')
  await expect(page.locator('#field-2')).toHaveValue('New second section')
  await expect(page.getByText('1 suggestions to review')).toBeVisible();expect(count).toBe(1)
})
for(const [status,body,copy] of [[429,{},'busy'],[422,{},'could not process'],[500,{},'temporarily unavailable'],[503,{},'free AI model'],[200,{went_well:42},'incomplete suggestion']]) {
  test('safe AI failure '+status+' '+copy,async({page})=>{
    await setup(page);await page.route('**/api/v1/journal/improve',route=>route.fulfill({status,json:body}))
    await openEditor(page);await page.locator('#field-1').fill('Keep these words.');await improve(page).click();await consent(page)
    await expect(page.getByRole('alert').filter({hasText:copy})).toBeVisible();await expect(page.locator('#field-1')).toHaveValue('Keep these words.')
  })
}
test('long text validation and slow request navigation',async({page})=>{
  await setup(page);let calls=0
  await page.route('**/api/v1/journal/improve',()=>{calls++})
  await openEditor(page);await page.locator('#field-1').fill('x'.repeat(5001));await improve(page).click();await consent(page)
  await expect(page.getByRole('alert').filter({hasText:'5,000'})).toBeVisible();expect(calls).toBe(0)
  await page.locator('#field-1').fill('A sentence.');await improve(page).click();await expect.poll(()=>calls).toBe(1)
  await page.waitForTimeout(13000)
  await expect(page.getByText('Taking a little longer',{exact:false})).toBeVisible()
  await page.getByRole('link',{name:'Journal history'}).click();await page.getByRole('button',{name:'Discard and leave'}).click()
  await expect(page).toHaveURL(/history/)
})
test('missing ID date route survives refresh and disables unsafe writes',async({page})=>{
  await setup(page,{entries:[entry]});await page.goto('/app/history')
  await page.getByRole('link',{name:'Open entry from 2026-12-10'}).click()
  await expect(page).toHaveURL(/entries\/date\/2026-12-10/)
  await expect(page.getByText(entry.went_well)).toBeVisible();await page.reload()
  await expect(page.getByText(entry.went_well)).toBeVisible();await expect(page.getByRole('button',{name:'Edit reflection'})).toBeDisabled()
  await page.getByRole('link',{name:'Back to history'}).click();await expect(page).toHaveURL(/history/)
})
for(const width of [320,360,390,430,768,1024,1440,1920]) {
 test('responsive screens '+width,async({page})=>{
  await page.setViewportSize({width,height:900});await setup(page,{entries:[{...entry,id:7}]})
  for(const path of ['/app/today?date=2026-12-10','/app/entries/7']) {
    await page.goto(path);await expect(page.locator(path.includes('today')?'#field-1':'.entry-sheet')).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.evaluate(() => document.fonts.ready);await page.waitForTimeout(600);await page.screenshot({path:shots+'/'+(path.includes('today')?'writing':'reading')+'-'+width+'.png',fullPage:true})
  }
 })
 test('responsive auth '+width,async({page})=>{
  await setup(page,{authenticated:false});await page.setViewportSize({width,height:900})
  for(const path of ['/login','/register']) {
    await page.goto(path);await expect(page.locator('.auth-card')).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.evaluate(() => document.fonts.ready);await page.waitForTimeout(600);await page.screenshot({path:shots+'/'+path.slice(1)+'-'+width+'.png',fullPage:true})
  }
 })
}
test('dark mobile long suggestion fits and actions remain reachable',async({page})=>{
 await setup(page,{theme:'dark'});await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'})
 await page.route('**/api/v1/journal/improve',route=>route.fulfill({json:{...route.request().postDataJSON(),went_well:'The words are clearer. '.repeat(100)}}))
 await openEditor(page);await page.locator('#field-1').fill('Some words.');await improve(page).click();await consent(page)
 const panel=page.getByRole('dialog',{name:'AI writing suggestion'});await expect(panel).toBeVisible()
 const box=await panel.boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(390)
 await expect(page.getByRole('button',{name:'Replace text',exact:true})).toBeInViewport()
 await page.evaluate(() => document.fonts.ready);await page.waitForTimeout(600);await page.screenshot({path:shots+'/suggestion-dark-mobile.png',fullPage:true})
})

test('authentication validation, password visibility, dark theme and successful transition', async ({page}) => {
  await setup(page,{authenticated:false,theme:'dark'})
  await page.goto('/register')
  await page.getByLabel('Username',{exact:true}).fill('synthetic-user')
  await page.getByLabel('Password',{exact:true}).fill('synthetic-password')
  await page.getByLabel('Confirm password').fill('different-password')
  await page.getByRole('button',{name:'Create my journal'}).click()
  await expect(page.getByRole('alert')).toHaveText('Passwords do not match.')
  await page.getByRole('button',{name:'Show password'}).click()
  await expect(page.getByLabel('Password',{exact:true})).toHaveAttribute('type','text')
  await page.getByRole('link',{name:'Sign in',exact:true}).click()
  await page.route('**/api/token/',route=>route.fulfill({status:401,json:{detail:'The username or password is incorrect.'}}))
  await page.getByRole('button',{name:'Enter my journal'}).click()
  await expect(page.getByRole('alert')).toHaveText('The username or password is incorrect.')
  await page.getByRole('button',{name:'Hide password'}).click()
  await page.waitForTimeout(7500)
  await page.screenshot({path:shots+'/login-dark-desktop.png',fullPage:true})
  await page.unroute('**/api/token/')
  await page.getByRole('button',{name:'Enter my journal'}).click()
  await expect(page).toHaveURL('/app')
})

test('saved ID enables edit; new typing survives a delayed save', async ({page}) => {
  await setup(page,{entries:[{...entry,id:7,mood:'Good'}]})
  let release
  await page.route('**/journal/daily-entries/7/',async route=>{
    if(route.request().method()==='GET') return route.fulfill({json:{...entry,mood:'Good'}})
    const payload = route.request().postDataJSON()
    await new Promise(resolve=>{release=resolve})
    await route.fulfill({json:{...payload,id:7}})
  })
  await page.goto('/app/entries/7')
  await page.getByRole('button',{name:'Edit reflection'}).click()
  await expect(page.locator('#field-1')).toHaveValue(entry.went_well)
  await page.locator('#field-1').fill('Words submitted for saving.')
  await page.getByRole('button',{name:'Save changes'}).click()
  await page.locator('#field-1').fill('New words typed during save.')
  await expect.poll(()=>Boolean(release)).toBe(true);release()
  await expect(page.getByText('Another page of your story, safely kept.')).toBeVisible()
  await expect(page.locator('#field-1')).toHaveValue('New words typed during save.')
  await expect(page.getByRole('button',{name:'Save changes'})).toBeEnabled()
})

test('native keyboard editing and mobile short viewport keep controls usable', async ({page}) => {
  await setup(page)
  await page.setViewportSize({width:360,height:420})
  await openEditor(page)
  const input = page.locator('#field-1')
  await input.fill('A thought')
  await input.press('End');await input.pressSequentially(' for tomorrow')
  await expect(input).toHaveValue('A thought for tomorrow')
  await input.press('Control+z')
  await expect(input).not.toHaveValue('A thought for tomorrow')
  await input.press('Control+Shift+z')
  await expect(input).toHaveValue('A thought for tomorrow')
  await improve(page).click()
  await expect(page.getByRole('button',{name:'Send to AI'})).toBeInViewport()
  await page.getByRole('button',{name:'Cancel',exact:true}).click()
  await expect(input).toHaveValue('A thought for tomorrow')
})

test('direct GET and edit refresh work without history or response IDs; repeated PATCH and DELETE use the known ID', async ({page}) => {
  await setup(page)
  let stored = {...entry,mood:'Good'}, gets=0, patches=0, deletes=0
  await page.route('**/journal/daily-entries/42/',async route=>{
    const method=route.request().method()
    if(method==='GET') { gets++;return route.fulfill({json:stored}) }
    if(method==='PATCH') { patches++;stored={...stored,...route.request().postDataJSON()};return route.fulfill({json:stored}) }
    if(method==='DELETE') { deletes++;return route.fulfill({status:204}) }
    throw new Error('Unexpected journal method '+method)
  })
  await page.goto('/app/entries/42')
  await expect(page.getByText(entry.went_well)).toBeVisible()
  expect(gets, 'initial detail GET').toBeGreaterThanOrEqual(1)
  await page.getByRole('button',{name:'Edit entry',exact:true}).click()
  await expect(page).toHaveURL('/app/entries/42/edit')
  await expect(page.locator('#field-1')).toHaveValue(entry.went_well)
  expect(gets, 'edit route GET').toBeGreaterThanOrEqual(2)
  await page.reload()
  await expect(page.locator('#field-1')).toHaveValue(entry.went_well)
  expect(gets, 'refreshed edit GET').toBeGreaterThanOrEqual(3)
  for(const text of ['First revision.','Second revision.']) {
    await page.locator('#field-1').fill(text)
    await page.getByRole('button',{name:'Save changes'}).click()
    await expect(page.getByRole('button',{name:'Save changes'})).toBeDisabled()
  }
  expect(patches).toBe(2)
  await page.getByRole('link',{name:'Back to reflection',exact:true}).click()
  await expect(page).toHaveURL('/app/entries/42')
  await expect(page.locator('.entry-sheet').getByText('Second revision.',{exact:true})).toBeVisible()
  await expect.poll(() => gets).toBeGreaterThanOrEqual(4)
  await page.getByRole('button',{name:'Delete',exact:true}).click()
  await page.getByRole('button',{name:'Delete reflection',exact:true}).click()
  await expect(page).toHaveURL('/app/history');expect(deletes).toBe(1)
})

test('detail fetch failure can retry and edit failure never displays a blank create form',async({page})=>{
  await setup(page);let failure=true
  await page.route('**/journal/daily-entries/42/',route=>route.fulfill(failure ? {status:404,json:{detail:'Not found'}} : {json:entry}))
  await page.goto('/app/entries/42/edit')
  await expect(page.getByRole('alert')).toContainText('could not be found')
  await expect(page.locator('#field-1')).toHaveCount(0)
  failure=false
  await page.getByRole('button',{name:'Try again'}).click()
  await expect(page.locator('#field-1')).toHaveValue(entry.went_well)
})
