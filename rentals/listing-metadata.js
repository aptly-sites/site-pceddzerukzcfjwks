// Used by both the static preview and the Pages response for crawlers.
globalThis.rentalMetadata=function(home,pageUrl){
 const a=home.address||{};
 const label=a.formattedAddress?.replace(/, USA$/,'')||a.address||home.name;
 const url=new URL(pageUrl);
 url.search='';url.hash='';
 if(home._id)url.searchParams.set('id',home._id);
 const rent=home.marketRent?.amount;
 const price=Number.isFinite(rent)?rent/100:null;
 const facts=[price!==null?'$'+price.toLocaleString('en-US')+' per month':'',home.beds!=null?home.beds+' beds':'',home.baths!=null?home.baths+' baths':'',home.totalArea>0?Number(home.totalArea).toLocaleString('en-US')+' sq ft':''].filter(Boolean);
 const description=label+' is available for rent'+(facts.length?' — '+facts.join(', '):'')+'. View photos, tour availability, and application details from H&H Management.';
 const residence={'@type':'Residence',name:label,address:{'@type':'PostalAddress',streetAddress:a.address,addressLocality:a.city,addressRegion:a.stateCode||a.state,postalCode:a.postalCode,addressCountry:'US'}};
 const image=[...(home.photo||[]),...(home.marketingFiles||[])].find(x=>typeof x==='string'&&x.startsWith('https://'));
 const schema={'@context':'https://schema.org','@type':'RealEstateListing',url:url.href,name:label+' for rent',description,about:residence,image};
 if(price!==null)schema.offers={'@type':'Offer',url:url.href,priceCurrency:'USD',price,businessFunction:'http://purl.org/goodrelations/v1#LeaseOut',priceSpecification:{'@type':'UnitPriceSpecification',price,priceCurrency:'USD',unitText:'month'}};
 return {title:label+' for rent | H&H Management',description,url:url.href,schema,image};
};
