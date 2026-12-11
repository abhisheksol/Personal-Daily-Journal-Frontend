import { test, expect } from '@playwright/test'
const ambition={id:1,title:'Build a life with room to explore',motivation:'Learn deeply. Travel slowly. Make something that matters.',description:'A reminder to invest in curiosity and make steady space for meaningful work.',status:'IN_PROGRESS',reminder_enabled:true,images:[{id:9,image_url:'/journey-mountains.jpg',caption:'The view ahead',is_cover_image:true}]}
const goals=[{id:2,title:'Launch my first independent project',description:'Turn a small idea into something useful.',ambition:[1],progress_type:'TASK',status:'PENDING'},{id:3,title:'Read twelve meaningful books',description:'A little perspective, one chapter at a time.',ambition:[1],progress_type:'NUMERIC',initial_value:0,current_value:4,target_value:12,unit:'books',status:'IN_PROGRESS'}]
for(const width of [390,1440])test('journey hierarchy and layout '+width,async({page})=>{
 await page.setViewportSize({width,height:950})
 await page.addInitScript(()=>{sessionStorage.setItem('journal_refresh_token','test');localStorage.setItem('journal_theme','light')})
 const token='test.'+Buffer.from(JSON.stringify({user_id:1,username:'Alex'})).toString('base64')+'.test'
 await page.route('**/*',route=>{
 const p=new URL(route.request().url()).pathname
 if(p.includes('/api/token/'))return route.fulfill({json:{access:token,refresh:'test'}})
 if(p==='/growth/ambitions/')return route.fulfill({json:[ambition]})
 if(p==='/growth/goals/')return route.fulfill({json:goals})
 if(p==='/growth/task-groups/')return route.fulfill({json:[{id:4,goal:2,title:'First steps',position:0}]})
 if(p==='/growth/tasks/')return route.fulfill({json:[{id:5,goal:2,task_group:4,title:'Sketch the idea',completion_date:null}]})
 if(p.includes('/journal/daily-entries/'))return route.fulfill({json:[]})
 return route.continue()
 })
 await page.goto('/app/journey/ambitions/1')
 await expect(page.getByRole('heading',{name:ambition.title})).toBeVisible()
 await expect(page.getByText('33%',{exact:true})).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await page.screenshot({path:`../design-review/journey-new-${width}.png`,fullPage:true})
 await page.getByText('Steps & task groups',{exact:true}).first().click()
 await page.getByText('First steps',{exact:true}).click()
 await expect(page.getByText('Sketch the idea',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Add task',exact:true}).first().click()
 await expect(page.getByRole('dialog')).toBeVisible()
 await page.getByRole('button',{name:'Close',exact:true}).click()
 await page.getByRole('button',{name:'Preview The view ahead'}).click()
 await expect(page.getByRole('dialog')).toBeVisible()
 await page.getByRole('button',{name:'Close',exact:true}).click()
 await page.getByLabel('Ambition actions').click()
 await page.getByRole('button',{name:'Edit ambition',exact:true}).click()
 await expect(page.getByRole('dialog')).toBeVisible()
})
