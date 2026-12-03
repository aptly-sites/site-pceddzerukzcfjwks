const citySearch=document.querySelector('[data-rental-city]');
const main=citySearch||document.querySelector('main'),params=new URLSearchParams(location.search);
function availabilityLabel(value){
 if(!value)return 'Availability on request';
 const us=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
 const day=us?us[3]+'-'+us[1].padStart(2,'0')+'-'+us[2].padStart(2,'0'):String(value).slice(0,10);
 const date=new Date(day+'T12:00:00Z');
 if(!Number.isFinite(date.getTime()))return 'Availability on request';
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Phoenix',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 return day<=today?'Available Now':'Available '+date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/Phoenix'});
}
function leasingInquiry(home){
 const dialog=document.getElementById('leasing-inquiry');
 const form=dialog.querySelector('form'),status=form.querySelector('[role=status]');
 const submit=form.querySelector('[type=submit]');
 dialog.querySelector('[data-inquiry-listing]').textContent=address(home)||title(home);
 dialog.querySelector('[data-close-inquiry]').onclick=()=>dialog.close();
 form.onsubmit=async event=>{
   event.preventDefault();
   if(submit.disabled)return;
   const data={...Object.fromEntries(new FormData(form)),listingId:home._id};
   submit.disabled=true;
   status.textContent='Sending your message…';
   try{
     const response=await fetch(form.action,{
       method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
     });
     const result=await response.json();
     status.textContent=result.message || 'Your message could not be sent. Please call leasing for help.';
     if(response.ok)form.reset();
   }catch{
     status.textContent='Your message could not be sent. Please call leasing for help.';
   }finally{
     submit.disabled=false;
   }
 };
 const trigger=button('Contact Us',()=>dialog.showModal(),'leasing-contact-link');
 trigger.setAttribute('aria-haspopup','dialog');
 trigger.setAttribute('aria-controls',dialog.id);
 return trigger;
}
function bookingPanel(aside,home){
 const base=home.marketRent?.amount,deposit=home.deposit?.amount;
 const fmt=n=>Number.isFinite(n)?(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'}):'Amount pending';
 const addRows=rows=>{
   const list=el('dl','','cost-rows');
   for(const [label,value] of rows){const row=el('div');row.append(el('dt',label),el('dd',fmt(value)));list.append(row)}
   aside.append(list);
 };
 const panelHead=el('div','','booking-head');panelHead.append(el('h2',money(home.marketRent)||'Rent on request'));
 aside.append(panelHead,el('p','Monthly base rent, plus fees'));
 if(home.pricingLoaded){
   const fees=home.aptlyListings?.representativeFees||[];
   const feeRows=type=>fees.filter(f=>f.type===type).map(f=>[f.title,f.amount?.amount]);
   const monthly=[['Base rent',base],...feeRows('monthly')];
   const once=[['Move-in deposit',deposit]];
   if(Number.isFinite(home.applicationFeeValue))once.push(['Application fee',home.applicationFeeValue]);
   if(home.holdingFeeValue>0)once.push(['Holding fee',home.holdingFeeValue]);
   once.push(...feeRows('moveIn'));
   const sum=rows=>rows.reduce((total,row)=>total+(Number.isFinite(row[1])?row[1]:0),0);
   aside.append(el('h3','Estimated monthly cost'),el('strong',Number.isFinite(base)?fmt(sum(monthly))+' / month':'Amount pending'));addRows(monthly);
   aside.append(el('h3','One-time move-in costs'));addRows(once);
   aside.append(el('h3','Estimated move-in costs'),el('strong',Number.isFinite(base)?fmt(sum(monthly)+sum(once)):'Amount pending'),el('p','Estimates include the first month and listed charges with published amounts. Final charges are confirmed upon approval.','cost-note'));
 }else aside.append(link('View current fees and move-in costs',portal+encodeURIComponent(home._id)));
 const contact=el('div','','leasing-contact'),contactActions=el('div','','leasing-contact-actions');
 const phone=String(home.leasingPhone||'').replace(/[^0-9+]/g,'');
 if(/^\+?\d{7,15}$/.test(phone)){
   const formatted=phone.replace(/^\+?1?(\d{3})(\d{3})(\d{4})$/,'$1-$2-$3');
   contactActions.append(link('Call Leasing: '+formatted,'tel:'+phone));
 }
 const share=el('details','','listing-share');
 const url=location.protocol==='file:'?portal+encodeURIComponent(home._id):new URL(path(home),location.href).href;
 const status=el('span');status.setAttribute('role','status');
 const copy=button('Copy link',async()=>{
   try{await navigator.clipboard.writeText(url);status.textContent='Link copied.'}
   catch{field.hidden=false;field.focus();field.select();status.textContent='Select and copy the listing link.'}
 });
 const field=el('input');field.value=url;field.readOnly=true;field.hidden=true;field.setAttribute('aria-label','Listing link');
 const trigger=el('summary');trigger.setAttribute('aria-label','Share listing');trigger.title='Share listing';
 trigger.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M7 10H5v11h14V10h-2"/></svg>';
 const menu=el('div','','share-options');
 share.append(trigger,menu);panelHead.append(share);
 share.addEventListener('keydown',event=>{if(event.key==='Escape'){share.open=false;trigger.focus()}});
 document.addEventListener('click',event=>{if(share.open&&!share.contains(event.target))share.open=false});
 menu.append(copy,link('Email listing','mailto:?subject='+encodeURIComponent(title(home))+'&body='+encodeURIComponent(url)),status,field);
 const requirements=document.getElementById('rental-requirements');
 const openRequirements=button('Rental requirements',()=>{
   requirements.showModal();requirements.scrollTop=0;
 },'requirements-link');
 openRequirements.setAttribute('aria-haspopup','dialog');
 openRequirements.setAttribute('aria-controls',requirements.id);
 const bookingActions=actions(home);bookingActions.firstElementChild.href="#tour-availability";
 contactActions.append(leasingInquiry(home));
 contact.append(contactActions,openRequirements);aside.append(contact,bookingActions);
}
function listingHero(home){
 const urls=photos(home),hero=el('section','','listing-hero');
 const heading=el('h1',title(home)),badge=el('span',availabilityLabel(home.availableDate),'hero-tour cta availability-badge');
 const features=el('section','','hero-features'),list=el('dl');
 const pets=(home.petRestrictions||[]).join(', ')||(home.petsAllowed===true?'Pets allowed':home.petsAllowed===false?'No pets':'Ask about pets');
 const area=Number(home.totalArea);
 const featuresData=[
   ['Type',home.unitType||home.buildingType,'building-memo'],
   ['Bedrooms',home.beds,'bed'],
   ['Bathrooms',home.baths,'bath'],
   ['Parking',home.parkingType,'garage-open'],
   ['SF',home.totalArea!=null&&Number.isFinite(area)&&area>0?area.toLocaleString('en-US'):null,'ruler-combined'],
   ['Pets',pets,'paw']
 ];
 for(const [name,value,icon] of featuresData){
   const row=el('div'),label=el('dt',name),symbol=new Image();
   symbol.src='feature-icons/'+icon+'.png';symbol.alt='';
   label.prepend(symbol);row.append(label,el('dd',value??'Ask H&H'));list.append(row);
 }
 const propertyAddress=address(home)||title(home);
 const words=propertyAddress.trim().split(/\s+/);
 // Each line owns its background so the photo follows the title's silhouette.
 const desired=propertyAddress.length*.61;
 let split=1;
 for(let i=2;i<words.length;i++){
   if(Math.abs(words.slice(0,i).join(' ').length-desired)<Math.abs(words.slice(0,split).join(' ').length-desired))split=i;
 }
 const lines=[words.slice(0,split).join(' '),words.slice(split).join(' ')].filter(Boolean);
 heading.replaceChildren(...lines.map(line=>el('span',line)));
 heading.setAttribute('aria-label',propertyAddress);
 function fitTitle(){
   heading.style.removeProperty('--fit-title');
   const limit=heading.clientWidth;
   if(!limit)return;
   const [first,second]=heading.children;
   if(second)second.style.removeProperty('font-size');
   const padding=parseFloat(getComputedStyle(first).paddingRight);
   const widthOf=line=>line.getBoundingClientRect().width-padding;
   const fontSize=parseFloat(getComputedStyle(heading).fontSize);
   const available=limit-padding;
   const firstWidth=widthOf(first);
   if(firstWidth>available && available>0){
     heading.style.setProperty('--fit-title',fontSize*available/firstWidth+'px');
   }
   if(second){
     const target=widthOf(first)*.88;
     const width=widthOf(second);
     if(width>target && target>0){
       second.style.fontSize=parseFloat(getComputedStyle(heading).fontSize)*target/width+'px';
     }
   }
 }
 new ResizeObserver(fitTitle).observe(hero);document.fonts.ready.then(fitTitle);
 if(urls.length>1){const preview=new Image();setRentalPhoto(preview,urls[1],480);preview.alt='';preview.className='feature-preview';features.append(preview)}
 features.append(el('h2','Rental features'),list);
 if(urls.length){
   const dialog=el('dialog','','photo-browser'),bar=el('div','','photo-bar'),grid=el('div','','photo-grid'),viewer=el('dialog','','photo-viewer');
   dialog.setAttribute('aria-label',title(home)+' photo gallery');viewer.setAttribute('aria-label','Enlarged property photo');
   const large=new Image(),counter=el('span'),tools=el('div','','photo-bar');let index=0;
   function show(n){index=(n+urls.length)%urls.length;setRentalPhoto(large,urls[index],1800,'100vw');large.alt=title(home)+' — photo '+(index+1);counter.textContent=(index+1)+' / '+urls.length}
   tools.append(button('Back to photos',()=>viewer.close()),counter);
   if(urls.length>1)tools.append(button('Previous',()=>show(index-1)),button('Next',()=>show(index+1)));
   viewer.append(tools,large);
   viewer.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))}};
   bar.append(el('h2','Property photos'),button('Close',()=>dialog.close()));dialog.append(bar,grid,viewer);
   function browse(){
     if(!grid.childElementCount)urls.forEach((src,i)=>{
       const thumb=button('',()=>{show(i);viewer.showModal()}),img=new Image();
       img.loading='lazy';setRentalPhoto(img,src,480);img.alt=title(home)+' — photo '+(i+1);thumb.append(img);grid.append(thumb);
     });
     dialog.showModal();
   }
   const cover=button('',browse,'listing-cover'),photo=new Image();setRentalPhoto(photo,urls[0],1200,'100vw');photo.alt=address(home)||title(home);cover.setAttribute('aria-label','Open all '+urls.length+' property photos');cover.append(photo);
   hero.append(cover,button(urls.length+(urls.length===1?' photo':' photos'),browse,'hero-photo-count'),dialog);
 }else hero.append(el('span','Photos unavailable','no-cover'));
 hero.append(heading,badge,features);return hero;
}
function quickAnswers(home){
 const section=el('section','','listing-questions');section.append(el('h2','Quick questions'));
 const pets=(home.petRestrictions||[]).join(', ')||(home.petsAllowed===true?'Pets are allowed.':home.petsAllowed===false?'Pets are not allowed.':null);
 for(const [question,answer] of [['When is this home available?',availabilityLabel(home.availableDate)],['What is the move-in deposit?',money(home.deposit)],['What is the pet policy?',pets],['What parking is available?',home.parkingType]]){
   if(!answer)continue;
   const item=el('details');item.append(el('summary',question),el('p',answer));section.append(item);
 }
 return section;
}
function sectionIllustration(name,width,height){
 const image=new Image(width,height);
 image.src=new URL(name+'.webp',rentalDetailUrl).href;image.alt='';image.className='section-illustration';
 image.loading='lazy';image.decoding='async';
 return image;
}
function nearbySchools(home, directory){
 const section=el('section','','listing-schools'),status=el('p','Loading nearby schools…');
 section.append(sectionIllustration('nearby-schools-map',280,198),el('h2',directory?'Schools in '+directory.city:'Nearby schools'),el('p',directory?'Explore schools with a '+directory.city+' address. Confirm attendance boundaries and enrollment with the district.':'Explore schools within five miles. Confirm attendance boundaries and enrollment with the district.'),status);
 status.setAttribute('role','status');
 const center=directory?directory.center.map(Number):coordinates(home);
 async function load(){
   status.replaceChildren('Loading nearby schools…');
   try{
     let schools=directory?.schools;
     if(!directory){
       const response=await fetch('https://app.getaptly.com/api/portal/schools/'+encodeURIComponent(home._id),{signal:AbortSignal.timeout(10000)});
       if(!response.ok)throw Error();
       schools=(await response.json()).data.content.schools.filter(s=>Number.isFinite(s.distance)&&s.distance<=5).sort((a,b)=>a.distance-b.distance);
     }
     if(!schools.length){status.textContent='No nearby schools are listed for this address.';return}
     const filters=el('div','','school-filters'),layout=el('div','','school-layout'),box=el('div','','map school-map'),list=el('ol'),count=el('span'),foot=el('div','','school-credit');
     function filter(label,options){
       const host=el('div','','school-select'),state={value:''};filters.append(host);
       window.mountSchoolFilter(host,label,options,value=>{state.value=value;page=0;expanded=false;render()});
       return state;
     }
     const query=el('input');
     if(directory){
       const label=el('label','Search schools');
       query.type='search';query.placeholder='School name or street';
       query.oninput=()=>{page=0;render()};
       label.append(query);filters.append(label);
     }
     const type=filter('School type',[['','All schools'],['public','Public'],['charter','Charter'],['private','Private']]);
     const grade=filter('Grade level',[['','All grade levels'],['p','Nursery / preschool'],['e','Elementary / grade school'],['m','Middle school'],['h','High school']]);
     let page=0,expanded=false;
     const all=button('View all schools',()=>{expanded=!expanded;page=0;render()});
     count.setAttribute('role','status');filters.append(count,all);
     const pager=el('div','','school-pager'),prev=button('‹ Previous',()=>{page--;render()}),next=button('Next ›',()=>{page++;render()}),pageLabel=el('span');
     pager.append(prev,pageLabel,next);layout.append(box,list);section.append(filters,layout,pager,foot);
     const credit=link('','https://www.greatschools.org/'),logo=new Image();logo.src=new URL('greatschools.webp',rentalDetailUrl).href;logo.alt='GreatSchools.org';logo.width=120;credit.append(logo);
     if(center)foot.append(link('Explore the area','https://www.google.com/maps/search/?api=1&query='+center.join(',')));
     if(directory)foot.append(link('GreatSchools directory · '+directory.checked,directory.source));
     foot.append(credit);
     const map=window.L&&center?L.map(box,{scrollWheelZoom:false}):null,markers=map?L.layerGroup().addTo(map):null;
     if(map)tiles(map,box);
     if(map&&!directory){L.marker(center,{title:address(home),icon:L.divIcon({className:'school-marker home-marker',html:'<svg aria-hidden="true" width="38" height="46" viewBox="0 0 38 46"><path d="M19 44C15 37 2 27 2 19a17 17 0 1 1 34 0c0 8-13 18-17 25Z" fill="#97492e" stroke="white" stroke-width="2"/><path d="m9 19 10-9 10 9h-3v9h-5v-7h-4v7h-5v-9Z" fill="#fff6e8"/></svg>',iconSize:[38,46],iconAnchor:[19,44],zIndexOffset:500})}).addTo(map)}else if(!map)box.hidden=true;
     function render(){
       const matches=schools.filter(s=>(!directory||(s.name+' '+s.street).toLowerCase().includes(query.value.trim().toLowerCase()))&&(!type.value||String(s.type).toLowerCase()===type.value)&&(!grade.value||String(s['level-codes']).toLowerCase().split(',').map(c=>c.trim()).includes(grade.value)||(grade.value==='p'&&/\b(PK|TK|NS)\b/i.test(s.level))));
       const start=expanded?0:page*20,rows=expanded?matches:matches.slice(start,start+20);
       count.textContent=matches.length?(start+1)+'–'+(start+rows.length)+' of '+matches.length+' schools':'No schools match these filters.';
       all.hidden=matches.length<=20;all.textContent=expanded?'Show fewer schools':'View all schools';
       pager.hidden=expanded||matches.length<=20;prev.disabled=page===0;next.disabled=start+20>=matches.length;pageLabel.textContent='Page '+(page+1)+' of '+Math.ceil(matches.length/20);
       list.replaceChildren();markers?.clearLayers();const points=center?[center]:[];
       (directory?matches:rows).forEach((s,i)=>{
         const n=(directory?i:start+i)+1,row=el('li'),info=el('div'),url=https(s['overview-url']),name=s.name||'School';
         info.append(url?link(name,url):el('strong',name),el('small',[s.type,s.level&&'Grades '+s.level].filter(Boolean).join(' · ')),el('small',[s.street,s.city,s.state,s.zip].filter(Boolean).join(', ')));
         row.append(el('span',n,'school-number'),info);if(!directory||(i>=start&&i<start+rows.length))list.append(row);
         if(map&&Number.isFinite(s.lat)&&Number.isFinite(s.lon)){
           const pt=[s.lat,s.lon];points.push(pt);const popup=el('div');popup.append(url?link(name,url):el('strong',name));
           L.marker(pt,{title:name,icon:L.divIcon({className:'school-marker',html:String(n),iconSize:[26,26]})}).bindPopup(popup).addTo(markers);
         }
       });
       if(map)map.fitBounds(points,{padding:[24,24],maxZoom:15});list.scrollTop=0;
     }
     render();status.remove();
   }catch{status.replaceChildren('School information is temporarily unavailable. ',button('Try again',load))}
 }
 queueMicrotask(load);return section;
}
function showingPicker(home){
 const section=el('section','','tour-section');section.id='tour-availability';
 section.append(sectionIllustration('tour-guide-with-key',520,466),el('h2','Available tour dates'));
 const calendar=home.tourCalendar,zone=calendar?.businessHours?.timezone;
 const duration=Number(calendar?.tourDurationMin),interval=Number(calendar?.timeSlot||duration);
 const fallback=()=>{section.append(el('p','Check current showing availability with the leasing team.'),actions(home).firstElementChild);return section};
 if(!zone||!Number.isInteger(duration)||duration<=0||!Number.isInteger(interval)||interval<=0||home.aptlyShowings?.active===false)return fallback();
 let localDate;
 try{localDate=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})}catch{return fallback()}
 const currentDay=()=>localDate.format(new Date());
 const clock=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit'});
 function slots(date){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<currentDay())return [];
   const day=new Date(date+'T12:00:00Z'),weekday=day.getUTCDay();
   const ranges=calendar.multiTimeRanges?.[weekday]??calendar.businessHours.timeRange?.[weekday];
   if(!ranges?.active)return [];
   const offset=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'longOffset'}).formatToParts(day).find(p=>p.type==='timeZoneName').value.replace('GMT','')||'+00:00';
   const minutes=v=>Math.floor(v/100)*60+v%100;
   const result=new Set();
   for(const range of ranges.slots||[ranges]){
     for(let m=minutes(range.startTime);m>=0&&m<1440&&m+duration<=minutes(range.endTime);m+=interval){
       const local=date+'T'+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+':00'+offset;
       const start=new Date(local);if(start>Date.now())result.add(start.toISOString());
     }
   }
   return [...result].sort();
 }
 function availableDays(today){
   const choices=[];
   const day=new Date(today+'T12:00:00Z');
   // Five weeks cover five bookable days even with a once-weekly schedule.
   for(let i=0;i<=35 && choices.length<5;i++,day.setUTCDate(day.getUTCDate()+1)){
     const date=day.toISOString().slice(0,10);
     if(slots(date).length)choices.push(date);
   }
   return choices;
 }
 if(!availableDays(currentDay()).length)return fallback();
 const host=el('div','','tour-picker');section.append(host);
 window.mountTourPicker(host,{availableDays,currentDay,slots,clock,duration,listingId:home._id});
 return section;
}
function showListingActivityToast(home,listingContent){
 const count=home.activeApplications;
 const hasCount=Number.isSafeInteger(count)&&count>=0;
 const active=hasCount&&count>0;
 const headline=hasCount?'Listing activity':'Rental listing';
 const detail=active?count+' active application'+(count===1?'':'s')+' for this home.'
   :hasCount?'No active applications for this home.'
   :home.availableDate?availabilityLabel(home.availableDate):'Contact the leasing team for availability.';
 const toast=el('div','','activity-toast');
 const icon=el('img','','activity-toast-icon');
 icon.src='feature-icons/'+(active?'toast-applications.webp':'toast-home.webp');
 icon.alt='';
 icon.width=56;
 icon.height=56;
 icon.decoding='async';
 const message=el('div');
 message.setAttribute('role','status');
 message.append(el('small',headline),el('strong',detail));
 const close=el('button','×');
 close.setAttribute('aria-label','Dismiss listing activity');
 let expiry;
 function dismiss(){
   clearTimeout(expiry);
   if(toast.classList.contains('leaving'))return;
   toast.classList.add('leaving');
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)toast.remove();
   else setTimeout(()=>toast.remove(),950);
 }
 close.onclick=dismiss;
 toast.append(icon,message,close);
 setTimeout(()=>{
   if(!listingContent.isConnected) return;
   listingContent.append(toast);
   expiry=setTimeout(dismiss,5900);
 },1800);
}
function detail(home,homes){
 const row=el('nav','','listing-nav');
 row.setAttribute('aria-label','Rental listing navigation');
 row.append(link('← Back to Available Rentals','index.html'));
 main.replaceChildren(row);
 if(home&&homes.length>1){
   const index=homes.findIndex(item=>item._id===home._id);
   const neighbors=el('div','','listing-neighbors');
   for(const [offset,label,rel] of [[-1,'Previous','prev'],[1,'Next','next']]){
     const target=homes[(index+offset+homes.length)%homes.length];
     const anchor=link(label,path(target));
     anchor.rel=rel;anchor.setAttribute('aria-label',label+' listing: '+title(target));
     neighbors.append(anchor);
   }
   row.append(neighbors);
 }
 if(!home){const robots=document.head.querySelector('meta[name=robots]')||document.head.appendChild(document.createElement('meta'));robots.name='robots';robots.content='noindex';main.append(el('h1','Home no longer listed'),link('Browse current homes','index.html','cta'));return}
 if(home.address?.city?.trim().toLowerCase()==='surprise'){
   window.dataLayer?.push({event:'listing_view',city:'Surprise',audience:'renter'});
 }
 const metadata=rentalMetadata(home,location.href);
 document.title=metadata.title;
 function headValue(selector,tag,attributes){
   const node=document.head.querySelector(selector)||document.head.appendChild(document.createElement(tag));
   for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
   return node;
 }
 headValue('meta[name="description"]','meta',{name:'description',content:metadata.description});
 if(/^https?:$/.test(location.protocol)){
   headValue('link[rel="canonical"]','link',{rel:'canonical',href:metadata.url});
   headValue('script[type="application/ld+json"]','script',{type:'application/ld+json'}).textContent=JSON.stringify(metadata.schema);
 }
 const columns=el('div','','detail'),content=el('div'),aside=el('aside','','booking');
 main.append(listingHero(home),columns);columns.append(content,aside);
 const stats=el('div','','facts');
 const rent=money(home.marketRent);
 const summary=[
   ['rent',rent && rent+' / month'],
   ['bed',home.beds!=null && home.beds+(Number(home.beds)===1?' bed':' beds')],
   ['bath',home.baths!=null && home.baths+(Number(home.baths)===1?' bath':' baths')],
   ['ruler-combined',home.totalArea!=null && Number(home.totalArea).toLocaleString()+' sq ft']
 ];
 for(const [icon,label] of summary){
   if(!label)continue;
   const fact=el('strong',label),symbol=new Image();
   symbol.src='feature-icons/'+icon+(icon==='rent'?'.svg':'.png');
   symbol.alt='';
   fact.prepend(symbol);stats.append(fact);
 }
 main.insertBefore(stats,columns);
 showListingActivityToast(home,columns);
 content.append(showingPicker(home));
 const tour=https(home.virtualTourUrl);
 if(tour){content.append(el('h2','Virtual tour'));if(new URL(tour).hostname==='my.matterport.com'){const frame=el('iframe');frame.src=tour;frame.title='Virtual tour of '+title(home);frame.allowFullscreen=true;content.append(frame)}content.append(link('Open virtual tour',tour))}
 if(home.marketingDescription)content.append(el('h2','About this home'),el('p',home.marketingDescription,'description'));
 content.append(quickAnswers(home),nearbySchools(home));bookingPanel(aside,home);
 const origin=window.L&&coordinates(home);
 const related=homes.filter(h=>h._id!==home._id&&coordinates(h)&&origin).sort((a,b)=>L.latLng(origin).distanceTo(coordinates(a))-L.latLng(origin).distanceTo(coordinates(b))).slice(0,3);
 if(related.length){const cards=el('div','','cards');cards.append(...related.map(card));main.append(el('h2','More homes nearby'),cards)}
}
function tiles(map){
 // Corners from the regional street-map export, in Web Mercator meters.
 const projection=L.CRS.EPSG3857;
 const bounds=[
   projection.unproject(L.point(-12544685.027812172,3923211.2392637059)),
   projection.unproject(L.point(-12436521.901106352,4007338.115590455))
 ];
 L.imageOverlay(new URL('phoenix-streets.webp', rentalDetailUrl).href,bounds,{pane:'tilePane',zIndex:0,
   attribution:'Map: Esri, HERE, Garmin, USGS, OpenStreetMap contributors and the GIS User Community'}).addTo(map);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:19,maxZoom:19,zIndex:1}).addTo(map);
}
function search(allHomes){
 const homes=citySearch?allHomes.filter(h=>h.publishedForRent===true && h.address?.city?.trim().toLowerCase()===citySearch.dataset.rentalCity.toLowerCase()):allHomes;
 const snapshot=document.querySelector('#asking-rents');
 if(snapshot&&citySearch){
   const rents=homes.map(h=>h.marketRent).filter(r=>Number.isFinite(r?.amount)&&r.amount>0).sort((a,b)=>a.amount-b.amount);
   if(rents.length){
     const low=money(rents[0]),high=money(rents[rents.length-1]);
     snapshot.textContent=(low===high?low:low+'–'+high)+' per month across '+rents.length+' currently listed '+citySearch.dataset.rentalCity+' '+(rents.length===1?'home':'homes')+' with published pricing in H&H’s rental feed. Checked '+new Date().toLocaleDateString('en-US',{timeZone:'America/Phoenix'})+'.';
   }else snapshot.textContent='There are currently no priced '+citySearch.dataset.rentalCity+' listings in H&H’s feed.';
 }
 if(/^https?:$/.test(location.protocol) && !document.querySelector('link[rel=canonical]')){
   const canonical=document.createElement('link');canonical.rel='canonical';canonical.href=location.origin+location.pathname;document.head.append(canonical);
 }
 const heading=el(citySearch?'h2':'h1'), filters=el('div','','filters map-filters'),count=el('p','','result-count');
 count.setAttribute('role','status');
 const stage=el('section','','map-stage'), mapActions=el('div','','map-actions'),box=el('div','','map'),deck=el('div','','arc-deck');
 box.setAttribute('aria-label','Rental map');deck.setAttribute('aria-label','Rental previews');
 const controls=el('div','','arc-controls'),position=el('span');
 const previous=button('‹',()=>select(active-1)),next=button('›',()=>select(active+1));
 previous.setAttribute('aria-label','Previous home');next.setAttribute('aria-label','Next home');
 controls.append(previous,position,next);stage.append(mapActions,box,deck,controls);
 const mast=el('div','','search-mast'),seeker=new Image();
 seeker.src=new URL('home-seeker.webp', rentalDetailUrl).href;seeker.alt='';
 mast.append(heading,seeker);
 main.replaceChildren(mast,filters,count,stage);
 if(!citySearch){
   const links=el('div','','actions');
   for(const city of ['Surprise','Peoria','Sun City'])links.append(link('Homes for rent in '+city+', AZ','../homes-for-rent-'+city.toLowerCase().replaceAll(' ','-')+'-az'+(location.protocol==='file:'?'.html':'')));
   main.append(links);
 }
 const cities=[...new Set(homes.map(h=>h.address?.city).filter(Boolean))].sort();
 const requested=citySearch?.dataset.rentalCity||params.get('city')||'';
 const values={city:cities.find(c=>c.toLowerCase()===requested.toLowerCase())||requested,min:'',price:'',beds:'',baths:'',exactBeds:false,query:''};
 if(values.city&&!cities.includes(values.city))cities.push(values.city);
 let results=[],active=0,map,group,markers=[],previews=[],drag=null,suppressClick=false;
 if(window.L){
   map=L.map(box,{scrollWheelZoom:false}).setView([33.56,-112.2],10);tiles(map,box);
   group=L.markerClusterGroup({maxClusterRadius:36,iconCreateFunction:c=>L.divIcon({className:'cluster',iconSize:[54,54],html:c.getChildCount()+'<small>HOMES</small>'})}).addTo(map);
 }else box.textContent='Map unavailable. Browse the home previews below.';
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let offset=0,target=0,visible=false,frame=0,lastTime=0,step=1,lastInput=0;
 const wrap=n=>(n%results.length+results.length)%results.length;
 function paint(){
   const size=results.length;
   if(!size)return;
   active=wrap(Math.round(offset));
   previews.forEach((node,i)=>{
     const distance=i-offset-size*Math.round((i-offset)/size);
     node.style.setProperty('--x',distance*step+'px');
     node.style.setProperty('--photo-offset',Math.max(-8,Math.min(8,-distance*5))+'%');
     node.classList.toggle('current',i===active);
     node.querySelector('a').tabIndex=i===active?0:-1;
     markers[i]?.getElement()?.classList.toggle('selected-pin',i===active);
   });
   position.textContent=(active+1)+' / '+size;
   previous.disabled=next.disabled=size<2;
 }
 function tick(now){
   frame=0;
   const dt=Math.min(50,now-(lastTime||now));lastTime=now;
   if(!visible||document.hidden||results.length<2){lastTime=0;return}
   const autoplay=!reduced.matches&&!drag&&!deck.matches(':hover')&&!controls.matches(':hover')&&!stage.contains(document.activeElement)&&now-lastInput>1700;
   if(autoplay)target+=dt*.00018;
   const diff=target-offset;
   offset=reduced.matches||Math.abs(diff)<.001?target:offset+diff*(1-Math.exp(-dt/105));
   paint();
   if(visible)frame=requestAnimationFrame(tick);
 }
 function wake(){if(!frame)frame=requestAnimationFrame(tick)}
 function select(index,focus=false){
   if(!results.length)return;
   const n=results.length;
   target=index+n*Math.round((offset-index)/n);lastInput=performance.now();
   if(focus)previews[wrap(index)].querySelector('a').focus({preventScroll:true});
   wake();
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(deck);
 document.addEventListener('visibilitychange',wake);
 deck.onpointerdown=e=>{
   if(results.length<2||e.button!==0)return;
   drag={x:e.clientX,start:offset,time:performance.now(),moved:false};target=offset;
 };
 deck.onpointermove=e=>{
   if(!drag)return;
   const dx=drag.x-e.clientX;
   if(Math.abs(dx)<5&&!drag.moved)return;
   drag.moved=true;deck.setPointerCapture(e.pointerId);target=drag.start+dx*1.4/step;wake();
 };
 function release(cancel){
   if(!drag)return;
   if(drag.moved){
     suppressClick=true;setTimeout(()=>suppressClick=false,0);
     const velocity=(target-drag.start)/Math.max(80,performance.now()-drag.time);
     target=Math.round(target+(cancel?0:Math.max(-2,Math.min(2,velocity*180))));
   }
   lastInput=performance.now();drag=null;wake();
 }
 deck.onpointerup=()=>release(false);deck.onpointercancel=()=>release(true);
 deck.onpointerleave=()=>{if(drag&&!drag.moved)release(true)};
 deck.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();select(active+(e.key==='ArrowLeft'?-1:1),true)}};
 deck.addEventListener('wheel',e=>{
   if(results.length<2||e.ctrlKey)return;
   const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   if(!delta)return;
   e.preventDefault();lastInput=performance.now();
   target+=delta*(e.deltaMode===1?16:e.deltaMode===2?step:1)/step;
   wake();
 },{passive:false});
 function measure(){step=(previews[0]?.offsetWidth||200)+24;paint()}
 const clear=()=>{Object.assign(values,{city:citySearch?.dataset.rentalCity||'',min:'',price:'',beds:'',baths:'',exactBeds:false,query:''});render()};
 const updateFields=window.mountRentalFilters(filters,cities,values,(key,value)=>{
   if(key==='range') [values.min,values.price]=value;
   else values[key]=value;
   render();
 },clear,homes,!!citySearch);
 addAffordabilityCalculator(mapActions,price=>{values.min='';values.price=String(price);render()});
 const expand=citySearch?link('Expand your search','rentals/index.html','cta'):button('Expand your search',clear,'cta');
 const hiddenCount=el('span');
 expand.append(hiddenCount);
 const expansion=el('div','','map-expansion');
 expansion.hidden=true;
 expansion.append(expand);mapActions.append(expansion);
 function updateExpansion(){
   const visible=map?markers.filter(marker=>map.getBounds().contains(marker.getLatLng())).length:results.length;
   const hidden=allHomes.length-visible;
   expansion.hidden=hidden===0 || (!citySearch&&!params.get('city')&&visible>0);
   hiddenCount.textContent=hidden+' available '+(hidden===1?'property':'properties')+' hidden';
 }
 map?.on('moveend',updateExpansion);
 function render(){
   updateFields();
   results=homes.filter(h=>(!values.city||h.address?.city?.trim().toLowerCase()===values.city.toLowerCase())&&window.matchesRentalFilters(h,values)&&address(h).toLowerCase().includes(values.query.trim().toLowerCase()));
   heading.textContent=citySearch?'Available rental homes in '+citySearch.dataset.rentalCity:'Find a home in the West Valley';
   count.textContent=results.length+' '+(results.length===1?'home':'homes')+(values.city?' in '+values.city:'');
   group?.clearLayers();markers=[];deck.replaceChildren();drag=null;controls.hidden=!results.length;stage.classList.toggle('empty',!results.length);
   previews=results.map((h,i)=>{
     const item=el('article','','arc-card'),a=link('',path(h)),img=new Image(),caption=el('div','','arc-caption');
     const photo=photos(h)[0];if(photo){setRentalPhoto(img,photo,480);img.alt='';img.draggable=false;a.append(img)}
     a.draggable=false;caption.append(el('strong',money(h.marketRent)?money(h.marketRent)+' / month':'Rental home'),el('span',h.address?.address||title(h)),el('small',[h.address?.city,...facts(h)].filter(Boolean).join(' · ')));
     a.append(caption);a.onclick=e=>{if(suppressClick||active!==i){e.preventDefault();if(!suppressClick)select(i,true)}};item.append(a);deck.append(item);
     const pt=coordinates(h);
     if(pt&&map){const marker=L.marker(pt,{title:title(h),icon:L.divIcon({className:'price',iconSize:[82,34],html:money(h.marketRent)||'Home'})}).on('click',()=>select(i,true));group.addLayer(marker);markers[i]=marker}
     return item;
   });
   if(!results.length){deck.append(el('p','No available properties.'));updateExpansion();return}
   const points=results.map(coordinates).filter(Boolean);
   if(map&&points.length)map.fitBounds(points,{paddingTopLeft:[45,35],paddingBottomRight:[45,Math.min(245,box.clientHeight*.43)],maxZoom:14});
   updateExpansion();offset=target=0;measure();wake();
 }
 group?.on('animationend',paint);new ResizeObserver(measure).observe(deck);render();
}
const schoolDirectory=document.querySelector('#school-directory');
if(schoolDirectory){
 const host=document.querySelector('#city-schools');
 const widget=nearbySchools(null,JSON.parse(schoolDirectory.textContent));
 const resources=host.querySelector('[data-school-resources]');
 if(resources)widget.append(resources);
 widget.id=host.id;host.replaceWith(widget);
}
if (!citySearch) {
const login=document.querySelector('.login'),nav=document.querySelector('header nav'),compact=matchMedia('(max-width:760px)');
function menu(){login.open=false;login.querySelector('summary').textContent=compact.matches?'More':'Login';if(compact.matches)login.querySelector('div').prepend(nav);else login.before(nav)}
menu();compact.addEventListener('change',menu);document.addEventListener('click',e=>{if(!login.contains(e.target))login.open=false});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&login.open){login.open=false;login.querySelector('summary').focus()}});
}
(async()=>{try{
 const res=await fetch('https://app.getaptly.com/api/portal/listings/PcedDzeRuKZCfJwkS',{signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Error();const {data}=await res.json();const homes=data.filter(h=>h.publishedForRent!==false&&h._id);
 if(document.body.dataset.page==='home'){
   const home=homes.find(h=>h._id===params.get('id'));
   if(home){
     try{
       const response=await fetch('https://app.getaptly.com/api/portal/listing/'+encodeURIComponent(home._id),{signal:AbortSignal.timeout(8000)});
       if(response.ok){const full=await response.json();if(full._id===home._id)Object.assign(home,full,{pricingLoaded:true})}
     }catch{/* The booking panel links to Aptly when fee data is unavailable. */}
   }
   if(home&&home.publishedForRent!==false){
     try{
       const response=await fetch('https://app.getaptly.com/api/portal/context/'+encodeURIComponent(home._id)+'?audience=showing',{signal:AbortSignal.timeout(5000)});
       if(response.ok){const context=await response.json();if(context._id===home._id){
         if(Number.isSafeInteger(context.activeApplications))home.activeApplications=context.activeApplications;
         home.leasingPhone=context.companyInfo?.syndicationNotificationPhone;
         const config=context.aptlyListings||{};
         home.tourCalendar=(config.overrideCalendarEnabled?config.overrideCalendar:config.defaultCalendar)||context.companyInfo?.aptlyListings?.defaultCalendar;
         if(https(context.aptlyShowings?.link))home.aptlyShowings=context.aptlyShowings;
       }}
     }catch{/* The public listing remains the tour fallback. */}
   }
   detail(home?.publishedForRent===false?null:home,homes);
 }else search(homes);
}catch{if(citySearch?.querySelector('[data-rendered]'))return;main.replaceChildren(el(citySearch?'h2':'h1','Listings are unavailable'),el('p','The rental feed could not be loaded.'),button('Try again',()=>location.reload()),link('Browse the rental portal',portal,'cta'))}})();
