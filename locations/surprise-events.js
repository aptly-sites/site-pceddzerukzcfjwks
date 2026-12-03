(() => {
  const audience=document.body.dataset.audience;
  function record(event) {
    // Forward only to the site's configured analytics layer.
    window.dataLayer?.push({event,city:document.body.dataset.city,audience});
  }
  document.addEventListener('click', e=>{
    const a=e.target.closest('a');
    if(a?.dataset.event) record(a.dataset.event);
    else if(a?.protocol==='tel:') record('phone_click');
  });
  document.addEventListener('owner-lead-confirmed',()=>record('owner_analysis_submission'));
  if(location.protocol==='file:')for(const link of document.links){
    if(/\/((?:surprise|peoria|sun-city)-property-management|homes-for-rent-(?:surprise|peoria|sun-city)-az)$/.test(link.pathname)&&link.protocol==='file:')link.pathname+='.html';
  }
})();

const budget=document.querySelector('#rental-market .calc');
if(budget){
  const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
  budget.addEventListener('input',()=>{
    const [income,rent,utilities,deposit]=Array.from(budget.querySelectorAll('input'),input=>input.valueAsNumber);
    const valid=(...values)=>values.every(n=>Number.isFinite(n)&&n>=0);
    const monthly=rent+utilities;
    budget.querySelector('#total').textContent=valid(rent,utilities)?'Rent and utilities: '+dollars.format(monthly)+' per month':'Enter rent and utilities to estimate monthly costs.';
    budget.querySelector('#ratio').textContent=valid(rent,utilities)&&income>0?(100*monthly/income).toFixed(1)+'% of gross monthly income':'';
    budget.querySelector('#move').textContent=valid(rent,deposit)?'First month’s rent + deposit: '+dollars.format(rent+deposit):'Enter rent and deposit to estimate move-in costs.';
  });
}
