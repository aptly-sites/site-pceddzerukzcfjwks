(()=>{
 const section=document.querySelector('.searchable-faq');
 const search=section.querySelector('.faq-search'),input=search.querySelector('input');
 const rows=[...section.querySelectorAll('details')];
 const pages=section.querySelector('.faq-pages'),[previous,next]=pages.querySelectorAll('button');
 let page=0;
 function render(){
   const words=input.value.trim().toLowerCase().split(/\s+/);
   const matches=rows.filter(row=>words.every(word=>row.textContent.toLowerCase().includes(word)));
   const start=page*5,visible=matches.slice(start,start+5);
   for(const row of rows){
     row.hidden=!visible.includes(row);
     if(row.hidden)row.open=false;
   }
   search.querySelector('[role=status]').textContent=matches.length?'Showing '+(start+1)+'–'+(start+visible.length)+' of '+matches.length+(matches.length===1?' question':' questions'):'No matching questions. Try a different search.';
   pages.hidden=matches.length<=5;
   previous.disabled=page===0;
   next.disabled=start+5>=matches.length;
   pages.querySelector('span').textContent='Page '+(page+1)+' of '+Math.ceil(matches.length/5);
 }
 input.oninput=()=>{page=0;render()};
 previous.onclick=()=>{page--;render()};
 next.onclick=()=>{page++;render()};
 search.hidden=false;render();
})();
