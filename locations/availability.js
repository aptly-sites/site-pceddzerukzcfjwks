(()=>{
 const section=document.querySelector('#rentals');
 const city=section.dataset.city;
 const list=section.querySelector('.cards'),status=section.querySelector('[role=status]');
 const expansion=link('Expand your search','../rentals/index.html','cta');
 const hiddenCount=el('span');
 expansion.append(hiddenCount);
 expansion.hidden=true;
 status.before(expansion);
 const filters=el('div','','filters map-filters');
 status.before(filters);
 const initial={min:'',price:'',beds:'',baths:'',exactBeds:false,query:''};
 const values={...initial};
 let homes=[],total=0,updateFields;
 function render(){
   updateFields();
   const matches=homes.filter(h=>window.matchesRentalFilters(h,values)&&address(h).toLowerCase().includes(values.query.trim().toLowerCase()));
   status.textContent=matches.length?matches.length+' available '+(matches.length===1?'home':'homes')+' in '+city+'.':'No current rentals in '+city+'.';
   const shown=matches.slice(0,3);
   list.replaceChildren(...shown.map(card));
   const hidden=total-shown.length;
   expansion.hidden=hidden===0;
   hiddenCount.textContent=hidden+' available '+(hidden===1?'property':'properties')+' hidden';

 }
 async function load(){
   status.textContent='Checking available homes…';
   try{
     const response=await fetch('https://app.getaptly.com/api/portal/listings/PcedDzeRuKZCfJwkS',{signal:AbortSignal.timeout(15000)});
     if(!response.ok)throw Error();
     const {data}=await response.json();
     const available=data.filter(h=>h._id&&h.publishedForRent!==false);
     total=available.length;
     homes=available.filter(h=>h.address?.city?.trim().toLowerCase()===city.toLowerCase());
     updateFields=window.mountRentalFilters(filters,[city],values,(key,value)=>{
       if(key==='range') [values.min,values.price]=value;
       else values[key]=value;
       render();
     },()=>{Object.assign(values,initial);render()},homes,true);
     render();
     const actions=section.querySelector('.budget');addAffordabilityCalculator(actions,value=>{values.min='';values.price=String(value);render()});
   }catch{status.replaceChildren('Availability could not be loaded. ',button('Try again',load))}
 }
 load();
})();
