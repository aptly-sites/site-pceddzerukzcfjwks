const form=document.querySelector('#owner-inquiry'),notice=form.querySelector('[role=status]');
let scenario=null;
window.addEventListener('owner-calculator-inquiry',({detail})=>{
 scenario=detail;
 if(detail.address)form.elements.address.value=detail.address;
 form.elements.includeCalculator.checked=false;
 document.querySelector('#include-scenario').hidden=false;
});
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const submit=form.querySelector('button.cta');
 if(submit.disabled)return;
 const data=Object.fromEntries(new FormData(form));
 data.includeCalculator=!!scenario && form.elements.includeCalculator.checked;
 if(data.includeCalculator)data.calculator=scenario.calculator;
 data.formSource=scenario?.source||form.dataset.source||'Owners page — rental analysis';
 data.pageUrl=location.href;data.pageTitle=document.title;
 submit.disabled=true;notice.textContent='Sending your request…';
 try{
   if(location.protocol==='file:')throw Error();
   const res=await fetch('/api/owner-lead',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
   const body=await res.json();
   if(!res.ok){notice.textContent=body.message||'Please call 877-318-9946 for assistance.';return}
   if(!data.website) document.dispatchEvent(new Event('owner-lead-confirmed'));
   notice.textContent=body.message;form.reset();scenario=null;document.querySelector('#include-scenario').hidden=true;
 }catch{notice.textContent='Your request could not be sent. Please call 877-318-9946.'}
 finally{submit.disabled=false}
});
