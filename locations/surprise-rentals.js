// Shared by the Pages Function and the local HTML preview.
globalThis.surpriseInventory = (() => {
  const source = 'https://app.getaptly.com/api/portal/listings/PcedDzeRuKZCfJwkS';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const secure = value => typeof value === 'string' && /^https:\/\//i.test(value) ? value : '';
  async function load(city='Surprise') {
    const res = await fetch(source, {signal:AbortSignal.timeout(8000),cf:{cacheTtl:60}});
    if (!res.ok) throw Error('Listings unavailable');
    const {data} = await res.json();
    return data.filter(h => h._id && h.publishedForRent === true && h.address?.city?.trim().toLowerCase() === city.toLowerCase());
  }
  function render(homes, local = false, city = 'Surprise') {
    const list = [], cards = [];
    for (const h of homes) {
      const id = encodeURIComponent(h._id);
      const detail = 'rentals/home' + (local ? '.html' : '') + '?id=' + id;
      const address = h.address.formattedAddress || h.address.address || h.name;
      const photo = [...(h.photo || []), ...(h.marketingFiles || [])].map(secure).find(Boolean);
      const image = photo?.replace('https://workturbo.net/cdn-cgi/image//','https://workturbo.net/cdn-cgi/image/width=800,fit=scale-down,quality=80,format=auto/');
      const price = Number.isFinite(h.marketRent?.amount) ? h.marketRent.amount / 100 : null;
      const facts = [h.beds != null && h.beds+' beds', h.baths != null && h.baths+' baths'].filter(Boolean).join(' · ');
      const date = String(h.availableDate || '').slice(0,10);
      const today = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Phoenix'}).format(new Date());
      const availability = /^\d{4}-\d\d-\d\d$/.test(date) ? (date <= today ? 'Available now' : 'Available '+date) : 'Check availability';
      const tour = h.aptlyShowings?.active ? secure(h.aptlyShowings.link) || 'https://portal.getaptly.com/search/PcedDzeRuKZCfJwkS/'+id : '';
      const apply = secure(h.applicationUrl) || (h.aptlyScreening?.active && secure(h.aptlyScreening.link));
      cards.push(`<article class="card" data-price="${price??''}" data-beds="${escape(h.beds??'')}" data-baths="${escape(h.baths??'')}" data-pets="${h.petsAllowed===true}">${photo?`<img loading="${cards.length===0?'eager':'lazy'}" width="640" height="400" src="${escape(image)}" alt="Rental home at ${escape(address)}">`:''}<div class="card-body"><strong>${price===null?'Contact for rent':'$'+price.toLocaleString('en-US')+' / month'}</strong><h3><a data-event="listing_open" href="${detail}">${escape(address)}</a></h3><p>${escape(facts)} · ${availability}</p><div class="actions">${tour?`<a data-event="tour_open" href="${escape(tour)}">Tour this home</a>`:''}${apply?`<a data-event="application_open" href="${escape(apply)}">Apply online</a>`:''}</div></div></article>`);
      list.push({'@type':'ListItem',position:list.length+1,name:address,url:'/rentals/home?id='+id});
    }
    const status = homes.length ? homes.length+' available '+(homes.length===1?'home':'homes')+' in '+escape(city)+'.' : 'We don’t have any available homes in '+escape(city)+' right now.';
    return {html:`<p role="status">${status}</p><div class="cards">${cards.join('')}</div>`,list};
  }
  const error = '<p role="status">We couldn’t load the listings. <a href="">Try again</a> or <a href="rentals/index.html">browse West Valley rentals</a>.</p>';
  return {load,render,error};
})();
if (typeof document !== 'undefined') (async () => {
  const output=document.querySelector('#inventory-output'), form=document.querySelector('#home-filters');
  if (!output.hasAttribute('data-rendered')) {
    try {output.innerHTML=surpriseInventory.render(await surpriseInventory.load(),location.protocol==='file:').html}
    catch {output.innerHTML=surpriseInventory.error}
  }
  const cards=[...output.querySelectorAll('.card')];
  if(!cards.length)return;
  form.hidden=false;
  function filter(){
    let count=0;
    for(const card of cards){
      const d=card.dataset;
      card.hidden=['price','beds','baths'].some(k=>{
        const value=form.elements[k].value;
        return value!=='' && (d[k]==='' || (k==='price'?Number(d[k])>Number(value):Number(d[k])<Number(value)));
      }) || form.elements.pets.checked && d.pets!=='true';
      if(!card.hidden)count++;
    }
    output.querySelector('[role=status]').textContent=count?count+' matching '+(count===1?'home.':'homes.'):'No homes match these filters.';
  }
  form.addEventListener('input',filter);
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('reset',()=>queueMicrotask(filter));
})();
