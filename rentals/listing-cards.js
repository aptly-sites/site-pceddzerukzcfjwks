const portal='https://portal.getaptly.com/search/PcedDzeRuKZCfJwkS/';

const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{textContent:text??'',className:cls||''});
function link(label,url,cls){const a=el('a',label,cls);a.href=url;return a}
function button(label,action,cls){const b=el('button',label,cls);b.type='button';b.onclick=action;return b}
function https(value){try{const u=new URL(value);return u.protocol==='https:'?u.href:''}catch{return ''}}
const money=v=>Number.isFinite(v?.amount)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:v.amount%100?2:0}).format(v.amount/100):'';
const title=h=>h.marketingName||h.name||h.address?.address||'Rental home';
const address=h=>h.address?.formattedAddress?.replace(/, USA$/,'')||h.address?.address||'';
const rentalDetailUrl=new URL('home.html',document.currentScript.src);
const path=h=>rentalDetailUrl.href+'?id='+encodeURIComponent(h._id);
const photos=h=>[...new Set([...(h.photo||[]),...(h.marketingFiles||[])].map(https).filter(Boolean))];
function coordinates(h){const p=h.address?.geopoint;if(Array.isArray(p)&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90&&p[0]&&p[1])return [p[1],p[0]]}
const facts=h=>[h.beds!=null&&h.beds+' beds',h.baths!=null&&h.baths+' baths',h.totalArea!=null&&Number(h.totalArea).toLocaleString()+' sq ft'].filter(Boolean);
function actions(h){const row=el('div','','actions');row.append(link('Schedule a tour',https(h.aptlyShowings?.link)||portal+encodeURIComponent(h._id)),link('Apply',https(h.applicationUrl)||https(h.aptlyScreening?.link)||portal));return row}
function gallery(h,full=false){
 const urls=photos(h),box=el('div','','gallery');
 if(!urls.length){box.append(el('span','Photos unavailable'));return box}
 const img=new Image(),count=el('span','','counter');let i=0;
 function show(next){i=(next+urls.length)%urls.length;setRentalPhoto(img,urls[i],640);img.alt=title(h)+' — photo '+(i+1);count.textContent=(i+1)+' / '+urls.length}
 img.loading=full?'eager':'lazy';box.append(img,count);show(0);
 if(urls.length>1){for(const [label,dir,cls] of [['‹',-1,'prev'],['›',1,'next']]){const b=button(label,()=>show(i+dir),cls);b.setAttribute('aria-label',(dir<0?'Previous':'Next')+' photo of '+title(h));box.append(b)}
 box.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(i+(e.key==='ArrowLeft'?-1:1))}}}
 return box;
}
function card(h){
 const c=el('article','','card');c.tabIndex=-1;c.id='listing-'+h._id;
 const b=el('div','','card-body'),heading=el('h3');heading.append(link(title(h),path(h)));
 b.append(el('strong',money(h.marketRent)?money(h.marketRent)+' / month':'Rent on request'),heading,el('p',address(h)),el('p',facts(h).join(' · ')));
 if(h.availableDate)b.append(el('p','Available '+String(h.availableDate).slice(0,10)));
 const links=actions(h);links.prepend(link('View details',path(h),'cta'));b.append(links);c.append(gallery(h),b);return c;
}
function addAffordabilityCalculator(stage,applyBudget){
 const dialog=el('dialog','','affordability-dialog');
 dialog.setAttribute('aria-labelledby','affordability-title');
 const form=el('form'),heading=el('h2','Rent affordability');
 heading.id='affordability-title';
 const label=el('label','Monthly household income before taxes ($)');
 const income=el('input');
 income.type='number';income.min='1';income.step='0.01';income.required=true;
 label.append(income);
 const estimate=el('output');
 estimate.setAttribute('aria-live','polite');
 function budget(){return Math.floor(income.valueAsNumber*0.30)}
 income.oninput=()=>{
   estimate.textContent=income.validity.valid?'Estimated monthly rent budget: $'+budget().toLocaleString('en-US'):'';
 };
 const apply=el('button','Apply maximum rent','cta');
 apply.type='submit';
 form.onsubmit=e=>{e.preventDefault();applyBudget(String(budget()));dialog.close()};
 form.append(heading,el('p','Estimate a monthly rent budget using 30% of your gross household income.'),label,estimate,apply,button('Cancel',()=>dialog.close()));
 dialog.append(form);
 const open=button('Rent affordability',()=>{dialog.showModal();income.focus()},'affordability-trigger');
 open.setAttribute('aria-haspopup','dialog');
 stage.append(open,dialog);
}
