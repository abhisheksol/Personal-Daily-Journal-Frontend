import { test, expect } from '@playwright/test'
import fs from 'node:fs'

const shots = '../design-review/journey-workspace'
fs.mkdirSync(shots, {recursive:true})
const ambitionTitle = 'Build a life with room to explore, create, and keep learning'
const ambitions = [{id:1,title:ambitionTitle,motivation:'Learn deeply. Travel slowly. Make something that matters.',status:'IN_PROGRESS',images:[{id:9,image_url:'/journey-mountains.jpg',caption:'The view ahead',is_cover_image:true}]},{id:7,title:'A stronger, calmer everyday life',motivation:'None',description:null,status:'PENDING',images:[]}]
const goals = [
  {id:2,title:'Launch my first independent project',description:'Turn a small idea into something useful, one thoughtful step at a time.',ambition:[1,7],progress_type:'TASK_BASED',status:'IN_PROGRESS'},
  {id:3,title:'Read twelve meaningful books',description:'A little perspective, one chapter at a time.',ambition:[1],progress_type:'NUMERIC',initial_value:0,current_value:4,target_value:12,unit:'books',status:'IN_PROGRESS'},
  {id:4,title:'Make room for a daily walk',description:'None',ambition:[],progress_type:'TASK_BASED',status:'PENDING',deadline:'None'},
  {id:8,title:'Finish the first chapter',ambition:[7],progress_type:'TASK_BASED',status:'COMPLETED'},
  {id:9,title:'Reach my reading target',ambition:[],progress_type:'NUMERIC',initial_value:2,current_value:12,target_value:12,unit:'books',status:'COMPLETED'},
]
const groups = [{id:10,goal:2,title:'First steps',description:'Explore the idea before building.',position:0},{id:11,goal:2,title:'The next chapter',description:'None',position:1}]
async function setup(page,{theme='light',failure=false,empty=false}={}) {
  await page.addInitScript(theme=>{sessionStorage.setItem('journal_refresh_token','test');localStorage.setItem('journal_theme',theme)},theme)
  const token='test.'+Buffer.from(JSON.stringify({user_id:1,username:'Alex'})).toString('base64')+'.test'
  const day = new Date(Date.now()+330*60000).toISOString().slice(0,10)
  let tasks = [{id:20,goal:2,task_group:10,title:'Sketch the idea',deadline:day,estimated_time:'01:00:00',reminder_enabled:true,completion_date:null},{id:21,goal:2,task_group:null,title:'Make time to focus',deadline:'2099-12-20T12:00:00Z',estimated_time:'00:25:00',completion_date:null},{id:22,goal:2,task_group:10,title:'Gather inspiration',completion_date:'2026-12-01T10:00:00Z'},{id:23,goal:8,task_group:null,title:'Write a first draft',completion_date:'2026-12-01T10:00:00Z'}]
  await page.route('**/*', async route=>{
    const p=new URL(route.request().url()).pathname
    if(p.includes('/api/token/'))return route.fulfill({json:{access:token,refresh:'test'}})
    if(p==='/growth/ambitions/')return route.fulfill({json:empty?[]:ambitions})
    if(p==='/growth/goals/')return route.fulfill({json:empty?[]:goals})
    if(p==='/growth/task-groups/')return route.fulfill({json:empty?[]:groups})
    if(p==='/growth/tasks/')return route.fulfill(failure?{status:503,json:{detail:'Unavailable'}}:{json:empty?[]:tasks})
    if(/^\/growth\/tasks\/\d+\/$/.test(p) && route.request().method()==='PATCH') {
      const id=Number(p.split('/')[3]);const patch=route.request().postDataJSON()
      tasks=tasks.map(t=>t.id===id?{...t,...patch}:t)
      return route.fulfill({json:tasks.find(t=>t.id===id)})
    }
    if(p.includes('/journal/daily-entries/'))return route.fulfill({json:[]})
    return route.continue()
  })
}
async function fits(page) {
  await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)})
  await page.waitForTimeout(650) // Let the existing route entrance finish before capturing its final appearance.
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  expect(await page.evaluate(()=>visualViewport.scale)).toBe(1)
}
for(const width of [320,360,390,430,1024,1280,1440,1920])test(`three-level navigation at 100% / ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:950});await setup(page)
  await page.goto('/app/journey')
  await expect(page.getByRole('heading',{name:'Your ambitions'})).toBeVisible()
  await expect(page.getByRole('heading',{name:'Independent goals'})).toBeVisible()
  await expect(page.getByText('Add your first task →')).toBeVisible()
  await fits(page);await page.screenshot({path:`${shots}/overview-${width}.png`,fullPage:true})
  await page.locator('.overview-preview summary').first().click()
  await expect(page.getByRole('link',{name:/Launch my first independent project/})).toBeVisible()
  await page.locator('.vision-art').first().click()
  await expect(page.getByRole('heading',{name:ambitionTitle})).toBeVisible()
  await page.getByText('Steps & task groups',{exact:true}).first().click()
  await page.getByText('First steps',{exact:true}).click()
  await expect(page.getByText('Sketch the idea',{exact:true})).toBeVisible()
  await fits(page);await page.screenshot({path:`${shots}/ambition-${width}.png`,fullPage:true})
  await page.getByRole('link',{name:'Launch my first independent project',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Launch my first independent project'})).toBeVisible()
  await expect(page.getByText('Sketch the idea',{exact:true})).toHaveCount(1)
  await expect(page.getByText('1 hour',{exact:false})).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','33')
  await fits(page);await page.screenshot({path:`${shots}/goal-${width}.png`,fullPage:true})
  await page.getByRole('button',{name:'Complete Sketch the idea',exact:true}).click()
  await expect(page.getByRole('button',{name:'Reopen Sketch the idea',exact:true})).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','67')
  await page.getByRole('button',{name:'Complete Make time to focus',exact:true}).click()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','100')
  await expect(page.getByText(/Every task complete/)).toBeVisible()
  await page.getByRole('navigation',{name:'Journey breadcrumbs'}).getByRole('link',{name:ambitionTitle}).click()
  await expect(page.getByRole('heading',{name:ambitionTitle})).toBeVisible()
  await page.goBack();await expect(page.getByRole('heading',{name:'Launch my first independent project'})).toBeVisible()
  await page.reload();await expect(page.getByRole('heading',{name:'Launch my first independent project'})).toBeVisible()
  await page.goto('/app/journey/goals/3')
  await expect(page.getByText('Initial',{exact:true})).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','33')
  await expect(page.getByText(/Task groups are optional/)).toBeVisible();await fits(page)
  await page.goto('/app/journey/goals/4')
  await expect(page.getByText('Independent goal',{exact:true})).toBeVisible()
  await expect(page.getByText(/Add your first task to give/)).toBeVisible()
  await expect(page.getByText(/^(None|null|undefined)$/)).toHaveCount(0)
  await page.getByRole('button',{name:'Add task',exact:true}).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByLabel('Task group',{exact:true})).toHaveValue('')
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await page.goto('/app/journey/goals/8');await expect(page.getByText(/Every task complete/)).toBeVisible()
  await page.goto('/app/journey/goals/9');await expect(page.getByText(/Target reached/)).toBeVisible()
})
test('multiple ambition origins, dark theme and reduced motion',async({page})=>{
  await setup(page,{theme:'dark'});await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:950})
  await page.goto('/app/journey/ambitions/7')
  await expect(page.getByText('A meaningful future begins with one small step.')).toBeVisible()
  await page.getByRole('link',{name:'Launch my first independent project',exact:true}).click()
  await expect(page.getByRole('navigation',{name:'Journey breadcrumbs'}).getByRole('link',{name:ambitions[1].title})).toBeVisible()
  await fits(page);await page.screenshot({path:`${shots}/goal-dark-390.png`,fullPage:true})
  await page.goto('/app/journey/goals/2')
  await expect(page.locator('.connected-ambitions a')).toHaveCount(2)
  await page.goto('/app/journey');await expect(page.getByRole('heading',{name:'Your ambitions'})).toBeVisible();await fits(page);await page.screenshot({path:`${shots}/overview-dark-390.png`,fullPage:true})
})
test('failed task loading never reports fabricated zero progress',async({page})=>{
  await setup(page,{failure:true});await page.goto('/app/journey/goals/2')
  await expect(page.getByRole('button',{name:'Retry tasks',exact:true})).toBeVisible()
  await expect(page.getByText('Task progress is unavailable until tasks load.')).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveCount(0)
})
test('empty journey and unavailable deep links',async({page})=>{
  await setup(page,{empty:true});await page.goto('/app/journey')
  await expect(page.getByText('What would you love to work toward?')).toBeVisible()
  await page.goto('/app/journey/goals/999');await expect(page.getByText('This goal is unavailable.')).toBeVisible()
})
test('failed completion keeps actual progress and allows retry',async({page})=>{
  await setup(page)
  await page.route('**/growth/tasks/20/',route=>route.fulfill({status:500,json:{detail:'Could not save'}}))
  await page.goto('/app/journey/goals/2')
  await page.getByRole('button',{name:'Complete Sketch the idea',exact:true}).click()
  await expect(page.getByText('Could not update this task. Try again.')).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','33')
  await expect(page.getByRole('button',{name:'Complete Sketch the idea',exact:true})).toBeEnabled()
})
