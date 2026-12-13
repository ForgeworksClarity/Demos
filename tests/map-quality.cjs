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

const layoutQA=await page.evaluate(()=>{
  const left=document.querySelector('.layout>.panel:first-child');
  const right=document.querySelector('.layout>.panel:last-child');
  const ranking=document.querySelector('#ranking');
  const leftHeight=left.getBoundingClientRect().height;
  const rightHeight=right.getBoundingClientRect().height;
  const scrollable=ranking.scrollHeight>ranking.clientHeight+15;
  const overflow=getComputedStyle(ranking).overflowY;
  ranking.scrollTop=ranking.scrollHeight;
  const scrolled=ranking.scrollTop>0;
  return {pass:Math.abs(leftHeight-rightHeight)<=3&&scrollable&&scrolled&&overflow==='auto',leftHeight,rightHeight,rankingClientHeight:ranking.clientHeight,rankingScrollHeight:ranking.scrollHeight,scrollable,scrolled,overflow};
});
console.log('QA_LAYOUT',JSON.stringify(layoutQA));
if(!layoutQA.pass)process.exitCode=7;
await page.evaluate(()=>{document.querySelector('#ranking').scrollTop=0});

// Choropleth acceptance: real RS municipal boundaries, real geometry and metric/filter recomputation.
await page.screenshot({path:'map-qa-screenshot.png',fullPage:true,timeout:12000});
const municipalQA=await page.evaluate(async()=>{
  if(!ready||!map||!municipalGeo)return {pass:false,reason:'municipal data unavailable'};
  await Promise.race([new Promise(resolve=>map.once('idle',resolve)),new Promise(resolve=>setTimeout(resolve,2500))]);
  const before=updatedMunicipalGeo();
  const cax=before.features.find(f=>f.properties.name==='Caxias do Sul');
  const urban=urbanCaxias?.features?.[0];
  const urbanPoints=urban?.geometry?.coordinates?.flat(2)||[];
  const latitudeRange=urbanPoints.map(p=>p[1]);
  const scopeCorrect=cax?.properties.scope==='Área urbana — GeoCaxias 2026'&&urban?.properties.year===2026&&cax.geometry.type==='MultiPolygon'&&latitudeRange.length>0&&Math.max(...latitudeRange)<-29.04&&Math.min(...latitudeRange)>-29.26;
  const baseline=cax?.properties.revenue;
  const count=before.features.length;
  const layer=map.getLayer('municipios-choropleth');
  const borders=map.getLayer('municipios-boundaries');
  const visible=map.queryRenderedFeatures({layers:['municipios-choropleth']});
  document.getElementById('seller').value='A';
  document.getElementById('seller').dispatchEvent(new Event('change'));
  const after=updatedMunicipalGeo().features.find(f=>f.properties.name==='Caxias do Sul')?.properties.revenue;
  document.getElementById('seller').value='all';
  document.getElementById('seller').dispatchEvent(new Event('change'));
  await new Promise(resolve=>setTimeout(resolve,800));
  return {pass:!!layer&&!!borders&&count===496&&scopeCorrect&&baseline>after&&after>0&&visible.length>0,polygonCount:count,urbanScopeCorrect:scopeCorrect,visiblePolygons:visible.length,cityRevenueAll:baseline,cityRevenueSellerA:after,layer:!!layer,borders:!!borders};
});
console.log('QA_MUNICIPAL',JSON.stringify(municipalQA));
if(!municipalQA.pass)process.exitCode=6;

await page.screenshot({path:'map-qa-screenshot.png',fullPage:true,timeout:12000});

// Verify that zooming the heatmap automatically exposes customer pins and monthly details.
const zoomQA=await page.evaluate(async()=>{
  if(typeof map==='undefined'||!map||!ready)return {pass:false,error:'Map not ready'};
  map.jumpTo({center:[-51.179,-29.168],zoom:12.6});
  await Promise.race([new Promise(resolve=>map.once('idle',resolve)),new Promise(resolve=>setTimeout(resolve,2500))]);
  const auto=map.getLayer('demo-auto-pins');
  const pins=map.queryRenderedFeatures({layers:['demo-auto-pins']});
  const props=pins[0]?.properties;
  return {
    pass:!!auto&&map.getLayoutProperty('demo-auto-pins','visibility')==='visible'&&pins.length>0&&!!props?.monthLabel&&!!props?.revenue,
    zoom:map.getZoom(),visiblePins:pins.length,
    monthSample:props?.monthLabel||null,revenueSample:props?.revenue||null,
    mode
  };
});
console.log('QA_ZOOM',JSON.stringify(zoomQA));
if(!zoomQA.pass)process.exitCode=4;
await page.screenshot({path:'map-qa-zoom.png',fullPage:true,timeout:12000});
const hoverQA=await page.evaluate(()=>{
  const feature=map.queryRenderedFeatures({layers:['demo-auto-pins']})[0];
  if(!feature)return {pass:false,reason:'no pin feature'};
  const point=map.project(feature.geometry.coordinates);
  return {pass:true,x:point.x,y:point.y};
});
if(hoverQA.pass){
  const canvas=page.locator('#map canvas.maplibregl-canvas');
  const rect=await canvas.boundingBox();
  await page.mouse.move(rect.x+hoverQA.x,rect.y+hoverQA.y);
  await page.waitForTimeout(550);
}
const popup=await page.locator('.maplibregl-popup-content').first().textContent().catch(()=>null);
const hoverValid=!!popup&&popup.includes('Mês:')&&popup.includes('Faturamento:')&&popup.includes('2026');
console.log('QA_HOVER',JSON.stringify({pass:hoverValid,popup,hoverQA}));
if(!hoverValid)process.exitCode=5;

fs.writeFileSync('map-qa-network.json',JSON.stringify({requests,consoleErrors,errors,zoomQA,hoverValid},null,2));
fs.writeFileSync('map-qa-result.json',JSON.stringify(state,null,2));
console.log('QA_STATE',JSON.stringify(state));
console.log('QA_FAILED_REQUESTS',JSON.stringify(requests.slice(0,25)));
console.log('QA_PAGE_ERRORS',JSON.stringify(errors.slice(0,15)));
console.log('QA_CONSOLE_ERRORS',JSON.stringify(consoleErrors.slice(0,15)));
await browser.close({reason:'QA completed'});
if(state.status?.includes('Carregando'))process.exitCode=2;
})().catch(e=>{console.error(e);process.exitCode=3});
