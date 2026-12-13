const { chromium } = require('playwright-core');
const fs = require('fs');
setTimeout(()=>{console.error('QA watchdog: test execution timed out');process.exit(124)},85000).unref();
(async()=>{
const browser = await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',timeout:15000,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport:{width:1440,height:960}});
const requests=[],errors=[],consoleErrors=[];
page.on('requestfailed',q=>requests.push({url:q.url(),reason:q.failure()}));
page.on('response',r=>{if(r.status()>=400)requests.push({url:r.url(),status:r.status()})});
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',msg=>{if(msg.type()==='error')consoleErrors.push(msg.text())});
await page.goto(process.env.MAP_QA_URL||'https://forgeworksclarity.github.io/Demos/inteligencia-territorial/',{waitUntil:'domcontentloaded',timeout:45000});
await page.waitForTimeout(16000);
const state=await page.evaluate(()=>({
 title:document.title,
 status:document.querySelector('#status')?.textContent,
 statusDisplay:getComputedStyle(document.querySelector('#status')).display,
 maplibre:typeof window.maplibregl,
 mapCreated:!!document.querySelector('canvas.maplibregl-canvas'),
 canvasSize:(()=>{let c=document.querySelector('canvas.maplibregl-canvas');return c?[c.width,c.height]:null})(),
 ranking:document.querySelectorAll('.rank').length,
 librarySupported:window.maplibregl?(typeof window.maplibregl.supported==='function'?window.maplibregl.supported():'not-exposed'):null
}));
await page.screenshot({path:'map-qa-screenshot.png',fullPage:true,timeout:12000});
fs.writeFileSync('map-qa-network.json',JSON.stringify({requests,consoleErrors,errors},null,2));
fs.writeFileSync('map-qa-result.json',JSON.stringify(state,null,2));
console.log('QA_STATE',JSON.stringify(state));
console.log('QA_FAILED_REQUESTS',JSON.stringify(requests.slice(0,25)));
console.log('QA_PAGE_ERRORS',JSON.stringify(errors.slice(0,15)));
console.log('QA_CONSOLE_ERRORS',JSON.stringify(consoleErrors.slice(0,15)));
await browser.close({reason:'QA completed'});
if(state.status?.includes('Carregando'))process.exitCode=2;
})().catch(e=>{console.error(e);process.exitCode=3});
