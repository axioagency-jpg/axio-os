const { chromium } = require('playwright');
const TARGET='file:///Users/mykhailokalus/axio-demos/demo-eventing-tampa-bay/index.html';
(async () => {
  const b=await chromium.launch({headless:true});
  const p=await b.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  p.on('pageerror',e=>errors.push('PAGEERROR: '+e.message));
  await p.goto(TARGET,{waitUntil:'load'}); await p.waitForTimeout(3500);
  console.log('Title:', await p.title());
  console.log('Hero:', (await p.locator('.hero__headline').innerText()).replace(/\n/g,' '));
  console.log('Preloader removed:', (await p.locator('#pre').count())===0);
  await p.screenshot({path:'/tmp/ev-hero.png'});
  // reel
  await p.locator('#experiences').scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await p.evaluate(()=>{const r=document.querySelector('.reel');window.scrollTo(0,r.offsetTop+r.offsetHeight*0.4);}); await p.waitForTimeout(1400);
  await p.screenshot({path:'/tmp/ev-reel.png'});
  console.log('Reel word:', await p.locator('#reelWord').innerText());
  // services + final
  await p.locator('#services').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
  await p.screenshot({path:'/tmp/ev-services.png'});
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await p.waitForTimeout(1200);
  console.log('Footer visible:', await p.locator('.footer__logo').isVisible());
  await p.screenshot({path:'/tmp/ev-final.png'});
  // modal
  await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(400);
  await p.locator('.nav__cta [data-book]').click(); await p.waitForTimeout(400);
  console.log('Modal opens:', (await p.locator('#bookModal.open').count())===1);
  await p.selectOption('#bk-service',{index:1}); await p.fill('#bk-date','2026-09-20'); await p.selectOption('#bk-guests',{index:2});
  await p.fill('#bk-name','Test User'); await p.fill('#bk-email','t@co.com');
  await p.locator('#bookForm button[type="submit"]').click(); await p.waitForTimeout(400);
  console.log('Gate shows:', await p.locator('#bookStep2').isVisible());
  await p.locator('[data-gate]').first().click(); await p.waitForTimeout(200);
  console.log('Note shows:', await p.locator('#gateNote').isVisible());
  // mobile
  await p.locator('.modal__close').click();
  await p.setViewportSize({width:390,height:844}); await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(500);
  console.log('Mobile FAB:', await p.locator('.fab').isVisible());
  await p.screenshot({path:'/tmp/ev-mobile.png'});
  console.log('=== ERRORS:', errors.length); errors.slice(0,10).forEach(e=>console.log(' -',e));
  await b.close();
})();
