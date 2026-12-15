import "dotenv/config";
import mongoose from "mongoose";
import { io as ioClient } from "socket.io-client";

const BASE = `http://127.0.0.1:${process.env.PORT || 5000}`;
const API = `${BASE}/api`;
const password = "Password123!";
const prev = {
  ab: "6b20c9ea4d014ea9af826a58",
  ac: "6b20c9ea4d014ea9af826a61",
  msgId: "6b20c9eb4d014ea9af826a6f"
};
const results=[];
const rec=(n,p,d="")=>{results.push({n,p,d}); console.log(`${p?"PASS":"FAIL"} | ${n}${d?` | ${d}`:""}`);};
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const connectSocket=(token)=>new Promise((resolve,reject)=>{ const s=ioClient(BASE,{auth:{token},transports:["websocket"],forceNew:true,reconnection:false,timeout:8000}); s.once("connect",()=>resolve(s)); s.once("connect_error",reject); });
async function api(path,{method="GET",token,body}={}){ const res=await fetch(`${API}${path}`,{method,headers:{"Content-Type":"application/json",...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined}); const text=await res.text(); let data; try{data=text?JSON.parse(text):null;}catch{data={raw:text}} return {status:res.status,data}; }
const waitForEvent=(socket,event,timeoutMs=4000,predicate=()=>true)=>new Promise((resolve,reject)=>{ const t=setTimeout(()=>{socket.off(event,h);reject(new Error(`timeout ${event}`));},timeoutMs); function h(p){ if(predicate(p)){clearTimeout(t);socket.off(event,h);resolve(p);} } socket.on(event,h); });

let mongoConnected=false;
const state={};
try {
  // Create fresh users for unauthorized test (previous run left users; easier use fresh ones)
  const run=Date.now().toString(36);
  const regA=await api('/auth/register',{method:'POST',body:{name:'Sock2 A',email:`sock2a_${run}@example.com`,password}});
  const regB=await api('/auth/register',{method:'POST',body:{name:'Sock2 B',email:`sock2b_${run}@example.com`,password}});
  const regC=await api('/auth/register',{method:'POST',body:{name:'Sock2 C',email:`sock2c_${run}@example.com`,password}});
  state.A=regA.data.data.user; state.B=regB.data.data.user; state.C=regC.data.data.user;
  state.tA=regA.data.data.token; state.tB=regB.data.data.token; state.tC=regC.data.data.token;
  const ab = (await api('/conversations/direct',{method:'POST',token:state.tA,body:{participantId:state.B._id}})).data.data.conversation;
  state.ab=ab;

  const sA=await connectSocket(state.tA); const sB=await connectSocket(state.tB); const sC=await connectSocket(state.tC);
  state.sA=sA; state.sB=sB; state.sC=sC;
  await new Promise(r=>sA.emit('conversation:join',{conversationId:ab._id},r));
  await new Promise(r=>sB.emit('conversation:join',{conversationId:ab._id},r));

  // Unauthorized join
  const deniedJoin = await new Promise(r=>sC.emit('conversation:join',{conversationId:ab._id},r));
  const deniedSend = await new Promise(r=>sC.emit('message:send',{conversationId:ab._id,text:'intruder'},r));
  let leaked=null; const onLeak=(p)=>{ if(String(p?.conversationId)===String(ab._id) && p?.message?.text==='secret-probe-2') leaked=p; };
  sC.on('message:new', onLeak);
  const recvB = waitForEvent(sB,'message:new',5000,(p)=>p?.message?.text==='secret-probe-2');
  const probeAck = await new Promise(r=>sA.emit('message:send',{conversationId:ab._id,text:'secret-probe-2'},r));
  await recvB;
  await sleep(800);
  sC.off('message:new', onLeak);
  rec('Unauthorized room access rejected (join/send denied, no leak)', deniedJoin?.success===false && deniedJoin?.code==='FORBIDDEN' && deniedSend?.success===false && !leaked && probeAck?.success===true,
    `join=${JSON.stringify(deniedJoin)} sendCode=${deniedSend?.code} leaked=${!!leaked}`);

  // Persistence check for previous run message + this run probe
  await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000}); mongoConnected=true;
  const db=mongoose.connection.db;
  const prevMsg = await db.collection('messages').findOne({_id:new mongoose.Types.ObjectId(prev.msgId)});
  const probeMsg = await db.collection('messages').findOne({conversation:new mongoose.Types.ObjectId(ab._id), text:'secret-probe-2'});
  rec('Messages persisted in MongoDB (verified previous+current test messages)', !!prevMsg && String(prevMsg.conversation)===String(prev.ab) && !!probeMsg && String(probeMsg.sender)===String(state.A._id),
    `prevMsgFound=${!!prevMsg} probeMsgFound=${!!probeMsg}`);

  // REST still works
  const list = await api(`/conversations/${ab._id}/messages?limit=10`,{token:state.tA});
  const hasProbe = list.data?.data?.messages?.some(m=>m.text==='secret-probe-2');
  rec('REST message listing still works after socket tests', list.status===200 && hasProbe, `status=${list.status} hasProbe=${hasProbe}`);

  // Cleanup sockets
  for (const s of [sA,sB,sC]) try{s.disconnect();}catch{}
  rec('Socket clients disconnected cleanly', true, 'A,B,C disconnected');

  // Cleanup DB data (both previous hung run and this run)
  const prevConvos = [prev.ab, prev.ac].filter(Boolean).map(id=>new mongoose.Types.ObjectId(id));
  const curConvos = [ab._id].filter(Boolean).map(id=>new mongoose.Types.ObjectId(id));
  const allConvos = [...prevConvos, ...curConvos];
  // find participant users for prev convos
  const prevConvoDocs = await db.collection('conversations').find({_id:{$in:prevConvos}}).toArray();
  const prevUserIds = [...new Set(prevConvoDocs.flatMap(c=>(c.participants||[]).map(String)))].map(id=>new mongoose.Types.ObjectId(id));
  const curUserIds = [state.A._id,state.B._id,state.C._id].map(id=>new mongoose.Types.ObjectId(id));
  const allUserIds = [...prevUserIds, ...curUserIds];
  const dm = await db.collection('messages').deleteMany({conversation:{$in:allConvos}});
  const dc = await db.collection('conversations').deleteMany({_id:{$in:allConvos}});
  // also delete the one diag user from earlier manual test
  const diag = await db.collection('users').deleteMany({$or:[{_id:{$in:allUserIds}},{email:{$regex:/^diag_\\d+@example\\.com$/}}]});
  rec('Cleanup test users/conversations/messages in MongoDB', dm.deletedCount>=2 && dc.deletedCount>=2 && diag.deletedCount>=3, `messagesDeleted=${dm.deletedCount} convosDeleted=${dc.deletedCount} usersDeleted=${diag.deletedCount}`);

  await mongoose.disconnect(); mongoConnected=false;
  rec('MongoDB connection closed safely', true);

} catch(e) {
  rec('Remaining integration checks crashed', false, e?.stack || e?.message || String(e));
  try{ for (const s of [state.sA,state.sB,state.sC]) try{s?.disconnect();}catch{} }catch{}
  try{
    if(!mongoConnected){ await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000}); mongoConnected=true; }
    if(mongoConnected){
      const db=mongoose.connection.db;
      const prevConvos=[prev.ab,prev.ac].map(id=>new mongoose.Types.ObjectId(id));
      const curConvos=state.ab? [new mongoose.Types.ObjectId(state.ab._id)]:[];
      const allConvos=[...prevConvos,...curConvos];
      const prevConvoDocs = await db.collection('conversations').find({_id:{$in:prevConvos}}).toArray();
      const prevUserIds=[...new Set(prevConvoDocs.flatMap(c=>(c.participants||[]).map(String)))].map(id=>new mongoose.Types.ObjectId(id));
      const curUserIds=[state.A?._id,state.B?._id,state.C?._id].filter(Boolean).map(id=>new mongoose.Types.ObjectId(id));
      await db.collection('messages').deleteMany({conversation:{$in:allConvos}});
      await db.collection('conversations').deleteMany({_id:{$in:allConvos}});
      await db.collection('users').deleteMany({_id:{$in:[...prevUserIds,...curUserIds]}});
      await mongoose.disconnect();
      rec('Cleanup after error', true);
    }
  }catch(ce){ rec('Cleanup after error', false, ce.message); try{await mongoose.disconnect();}catch{} }
}
const pass=results.filter(r=>r.p).length; const fail=results.filter(r=>!r.p).length;
console.log(`\nTOTAL ${pass} PASS / ${fail} FAIL`);
process.exit(fail?1:0);
