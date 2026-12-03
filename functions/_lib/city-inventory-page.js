import '../../locations/surprise-rentals.js';

export async function cityInventoryPage({next, request}, city) {
  const page=await next();
  if(!page.ok)return page;
  const inventory=globalThis.surpriseInventory;
  let html=inventory.error, schema='', status=503, hasHomes=false;
  try {
    const result=inventory.render(await inventory.load(city),false,city);
    html=result.html;
    hasHomes=result.list.length>0;
    // Structured data ids and URLs must be absolute; build them from the host that served this request.
    const origin=new URL(request.url).origin;
    const id=origin+'/homes-for-rent-'+city.toLowerCase().replaceAll(' ','-')+'-az';
    const list=result.list.map(item=>({...item,url:new URL(item.url,origin).href}));
    const graph={'@context':'https://schema.org','@graph':[{'@type':'ItemList','@id':id+'#list',itemListElement:list},{'@type':'CollectionPage','@id':id+'#webpage',mainEntity:{'@id':id+'#list'}}]};
    schema='<script type="application/ld+json">'+JSON.stringify(graph).replace(/</g,'\\u003c')+'</script>';
    status=200;
  } catch { /* A feed outage is temporary. Never label it as zero inventory. */ }
  const result=new HTMLRewriter().on('#inventory-output',{element(el){el.setAttribute('data-rendered','');el.setInnerContent(html,{html:true})}})
    .on('#home-filters',{element(el){if(hasHomes)el.removeAttribute('hidden')}})
    .on('head',{element(el){el.append(schema,{html:true})}}).transform(page);
  const headers=new Headers(result.headers);
  headers.set('Cache-Control',status===200?'public, max-age=0, s-maxage=60':'no-store');
  if(status===503)headers.set('Retry-After','60');
  return new Response(result.body,{headers,status});
}
