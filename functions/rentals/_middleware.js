import '../../rentals/listing-metadata.js';

const feed='https://app.getaptly.com/api/portal/listings/PcedDzeRuKZCfJwkS';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export async function onRequest({request,next}){
 const url=new URL(request.url);
 const detail=/\/rentals\/home(?:\.html)?$/.test(url.pathname);
 const index=/\/rentals\/(?:index(?:\.html)?)?$/.test(url.pathname);
 const page=await next();
 if(request.method!=='GET'||!page.ok||(!detail&&!index)||!page.headers.get('content-type')?.includes('text/html'))return page;
 let homes;
 try{
   const response=await fetch(feed,{signal:AbortSignal.timeout(5000),cf:{cacheTtl:120}});
   if(!response.ok)throw Error();
   const payload=await response.json();
   homes=payload.data.filter(h=>h._id && h.publishedForRent!==false);
 }catch{return page}
 const home=homes.find(h=>h._id===url.searchParams.get('id'));
 const rewrite=new HTMLRewriter();
 if(detail&&!home){
   rewrite.on('head',{element:e=>e.append('<meta name="robots" content="noindex">',{html:true})});
   const result=rewrite.transform(page);
   return new Response(result.body,{status:404,headers:result.headers});
 }
 let head,body;
 if(detail){
   const m=globalThis.rentalMetadata(home,url);
   rewrite.on('title',{element:e=>e.setInnerContent(m.title)});
   head='<meta name="description" content="'+escape(m.description)+'"><link rel="canonical" href="'+escape(m.url)+'"><script type="application/ld+json">'+JSON.stringify(m.schema).replace(/</g,'\\u003c')+'</script>';
   body='<article><h1>'+escape(m.schema.about.name)+'</h1><p>'+escape(m.description)+'</p>'+ (home.marketingDescription?'<p>'+escape(home.marketingDescription)+'</p>':'')+'</article>';
 }else{
   url.search='';url.hash='';
   head='<link rel="canonical" href="'+escape(url.href)+'">';
   body='<h1>Available West Valley rentals</h1><p><a href="../homes-for-rent-surprise-az">Browse homes for rent in Surprise, AZ</a> · <a href="../homes-for-rent-peoria-az">Homes for rent in Peoria, AZ</a> · <a href="../homes-for-rent-sun-city-az">Homes for rent in Sun City, AZ</a></p><ul>'+homes.map(h=>'<li><a href="home?id='+encodeURIComponent(h._id)+'">'+escape(h.address?.formattedAddress||h.name)+'</a></li>').join('')+'</ul>';
 }
 // The interactive app replaces main after loading. The initial response also
 // gives readers and crawlers access to the inventory without running scripts.
 return rewrite.on('head',{element:e=>e.append(head,{html:true})})
   .on('main',{element:e=>e.append('<div class="listing-index-copy">'+body+'</div>',{html:true})}).transform(page);
}
