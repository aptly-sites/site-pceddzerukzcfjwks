import {clean,fieldsFrom,fieldKey,normalizeLead,prepareCard,aptly} from '../_lib/owner-leads.js';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const reply=(message,status=200)=>Response.json({message},{status,headers});
export async function onRequestPost({request,env}){
 if(!request.headers.get('content-type')?.includes('application/json'))return reply('Please submit the form as JSON.',415);
 if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return reply('Please submit from our website.',403);
 let body;try{if(Number(request.headers.get('content-length'))>20000)return reply('Request too large.',413);const raw=await request.text();if(raw.length>20000)return reply('Request too large.',413);body=JSON.parse(raw);}catch{return reply('Please check the form.',400);}
 if(clean(body?.website))return reply('Thank you. Your request has been received.');
 let lead;try{lead=normalizeLead(body,request);}catch(error){return reply(error instanceof Error?error.message:'Please check the form.',400);}
 const token=env.APTLY_API_TOKEN || env.APTLY_API_KEY;
 const board='tyZrwBTzKzDC2iH87';
 try{
  if(!token||!board)throw Error('Missing configuration');
  const base='/api/board/'+encodeURIComponent(board);
  const [schema,configuration]=await Promise.all([aptly('/api/schema/'+encodeURIComponent(board),token),aptly(base+'/configuration',token)]);
  const {card,contactField}=prepareCard(fieldsFrom(schema,configuration),lead);
  const result=await aptly('/api/contacts',token,{method:'POST',body:JSON.stringify({firstname:lead.firstName,lastname:lead.lastName,email:lead.email,phone:[{number:lead.phone,type:'mobile'}],contactType:'Owner'})});
  const id=(result.data??result)?._id;if(!id)throw Error('Missing contact confirmation');
  card[fieldKey(contactField)]=contactField.type==='persons'?[{_id:id}]:{_id:id};
  const created=await aptly(base,token,{method:'POST',body:JSON.stringify(card)});if(!(created.data??created)?._id)throw Error('Missing lead confirmation');
  return reply('Your consultation request has been received.');
 }catch(error){console.error('Owner lead submission failed:',error instanceof Error?error.message:'Unknown upstream error');return reply('We couldn’t send your request right now. Please try again or call 877-318-9946.',503);}
}
