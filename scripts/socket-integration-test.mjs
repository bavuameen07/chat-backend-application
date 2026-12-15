import "dotenv/config";
import mongoose from "mongoose";
import { io as ioClient } from "socket.io-client";
import fs from "fs";

const BASE = process.env.TEST_BASE_URL || `http://127.0.0.1:${process.env.PORT || 5000}`;
const API = `${BASE}/api`;
const RUN_ID = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const password = "Password123!";
const results = [];
const record = (name, pass, detail = "") => { results.push({name,pass,detail}); console.log(`${pass?"PASS":"FAIL"} | ${name}${detail?` | ${detail}`:""}`); };
const sleep = (ms)=>new Promise(r=>setTimeout(r,ms));
const waitForEvent = (socket, event, timeoutMs=5000, predicate=()=>true)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{socket.off(event,handler); reject(new Error(`Timeout waiting for ${event}`));}, timeoutMs);
  function handler(payload){ try{ if(predicate(payload)){ clearTimeout(timer); socket.off(event,handler); resolve(payload);} } catch(e){ clearTimeout(timer); socket.off(event,handler); reject(e);} }
  socket.on(event, handler);
});
const noEventWithin = async (socket, event, ms=1200, predicate=()=>true)=>{ let seen=null; const h=(p)=>{ if(predicate(p)) seen=p; }; socket.on(event,h); await sleep(ms); socket.off(event,h); return seen; };
async function api(path,{method="GET",token,body}={}){
  const res = await fetch(`${API}${path}`, {method, headers:{"Content-Type":"application/json", ...(token?{Authorization:`Bearer ${token}`}:{})}, body: body?JSON.stringify(body):undefined});
  const text = await res.text(); let data; try{data=text?JSON.parse(text):null;}catch{data={raw:text};}
  return {status:res.status,data};
}
function connectSocket(token){
  return new Promise((resolve,reject)=>{
    const socket = ioClient(BASE,{auth:{token}, transports:["websocket"], forceNew:true, reconnection:false, timeout:8000});
    socket.once("connect_error",(err)=>reject(err));
    socket.once("connect",()=>resolve(socket));
  });
}

async function main(){
  const state={};
  let mongoConnected=false;
  try {
    const health = await api("/health");
    record("1) Server health reachable", health.status===200 && health.data?.data?.db?.state==="connected", `status=${health.status} db=${health.data?.data?.db?.state}`);

    const regA = await api("/auth/register",{method:"POST",body:{name:"Socket User A", email:`sock_a_${RUN_ID}@example.com`, password}});
    const regB = await api("/auth/register",{method:"POST",body:{name:"Socket User B", email:`sock_b_${RUN_ID}@example.com`, password}});
    const regC = await api("/auth/register",{method:"POST",body:{name:"Socket User C", email:`sock_c_${RUN_ID}@example.com`, password}});
    state.A=regA.data?.data?.user; state.B=regB.data?.data?.user; state.C=regC.data?.data?.user;
    state.tA=regA.data?.data?.token; state.tB=regB.data?.data?.token; state.tC=regC.data?.data?.token;
    record("2) Create two+ test users via auth API", regA.status===201 && regB.status===201 && regC.status===201 && !!state.A?._id && !!state.B?._id, `A=${regA.status} B=${regB.status} C=${regC.status}`);

    const loginA = await api("/auth/login",{method:"POST",body:{email:`sock_a_${RUN_ID}@example.com`, password}});
    const loginB = await api("/auth/login",{method:"POST",body:{email:`sock_b_${RUN_ID}@example.com`, password}});
    if (loginA.data?.data?.token) state.tA = loginA.data.data.token;
    if (loginB.data?.data?.token) state.tB = loginB.data.data.token;
    const meA = await api("/auth/me",{token:state.tA});
    const meB = await api("/auth/me",{token:state.tB});
    record("3) Authenticate both users and obtain JWTs", loginA.status===200 && loginB.status===200 && meA.status===200 && meB.status===200 && meA.data?.data?.user?._id===state.A._id, `loginA=${loginA.status} loginB=${loginB.status} meA=${meA.status} meB=${meB.status}`);

    const abRes = await api("/conversations/direct",{method:"POST",token:state.tA,body:{participantId:state.B._id}});
    const acRes = await api("/conversations/direct",{method:"POST",token:state.tA,body:{participantId:state.C._id}});
    state.ab = abRes.data?.data?.conversation; state.ac = acRes.data?.data?.conversation;
    record("4) Create direct conversation A-B (and A-C for authz negative test)", abRes.status===201 && acRes.status===201 && !!state.ab?._id && !!state.ac?._id, `ab=${state.ab?._id} ac=${state.ac?._id}`);

    state.sA = await connectSocket(state.tA);
    state.sB = await connectSocket(state.tB);
    record("5) Connect two independent Socket.IO clients", state.sA.connected && state.sB.connected, `socketA=${state.sA.id} socketB=${state.sB.id}`);

    const joinA = await new Promise((resolve)=>state.sA.emit("conversation:join",{conversationId:state.ab._id}, resolve));
    const joinB = await new Promise((resolve)=>state.sB.emit("conversation:join",{conversationId:state.ab._id}, resolve));
    record("6) Join both clients to same conversation room", joinA?.success===true && joinB?.success===true, `joinA=${JSON.stringify(joinA)} joinB=${JSON.stringify(joinB)}`);

    const msgText = `hello-from-A-${RUN_ID}`;
    const recvPromise = waitForEvent(state.sB, "message:new", 6000, (p)=>p?.conversationId===String(state.ab._id) && p?.message?.text===msgText);
    const sendAck = await new Promise((resolve)=>state.sA.emit("message:send",{conversationId:state.ab._id, text:msgText, clientMessageId:`cid-${RUN_ID}`}, resolve));
    const recv = await recvPromise;
    state.msgId = recv?.message?._id || sendAck?.data?.message?._id;
    record("7) Send message from A and B receives instantly", sendAck?.success===true && recv?.message?.text===msgText && String(recv?.message?.sender?._id||recv?.message?.sender)===String(state.A._id), `ack=${sendAck?.success} received=${!!recv} msgId=${state.msgId}`);

    const bSawStart = waitForEvent(state.sB, "typing:start", 4000, (p)=>p?.conversationId===String(state.ab._id) && String(p?.user?._id)===String(state.A._id));
    state.sA.emit("typing:start",{conversationId:state.ab._id}); await bSawStart;
    const aSawStart = waitForEvent(state.sA, "typing:start", 4000, (p)=>p?.conversationId===String(state.ab._id) && String(p?.user?._id)===String(state.B._id));
    state.sB.emit("typing:start",{conversationId:state.ab._id}); await aSawStart;
    const bSawStop = waitForEvent(state.sB, "typing:stop", 4000, (p)=>p?.conversationId===String(state.ab._id) && String(p?.user?._id)===String(state.A._id));
    state.sA.emit("typing:stop",{conversationId:state.ab._id}); await bSawStop;
    const aSawStop = waitForEvent(state.sA, "typing:stop", 4000, (p)=>p?.conversationId===String(state.ab._id) && String(p?.user?._id)===String(state.B._id));
    state.sB.emit("typing:stop",{conversationId:state.ab._id}); await aSawStop;
    record("8) Typing indicators both directions (start+stop)", true, "A->B start/stop seen, B->A start/stop seen");

    const readEventP = waitForEvent(state.sA, "message:read", 5000, (p)=>p?.conversationId===String(state.ab._id) && String(p?.userId)===String(state.B._id));
    const readAck = await new Promise((resolve)=>state.sB.emit("message:read",{conversationId:state.ab._id}, resolve));
    const readEvent = await readEventP;
    record("9) Message read receipts", readAck?.success===true && !!readEvent?.readAt && Number(readEvent.modifiedCount) >= 1, `ack=${readAck?.success} modifiedCount=${readEvent?.modifiedCount} readAt=${readEvent?.readAt}`);

    // Presence: listen on A, connect C then disconnect C
    let sawOnline=false, sawOffline=false;
    const onPresence=(p)=>{ if(String(p?.userId)===String(state.C._id)){ if(p.isOnline===true) sawOnline=true; if(p.isOnline===false) sawOffline=true; } };
    state.sA.on("user:presence", onPresence);
    state.sC = await connectSocket(state.tC);
    await sleep(1000);
    const cWasOnline = sawOnline;
    state.sC.disconnect();
    await sleep(1200);
    state.sA.off("user:presence", onPresence);
    record("10) Online/offline presence events", cWasOnline && sawOffline, `onlineSeen=${cWasOnline} offlineSeen=${sawOffline}`);

    // Unauthorized room access
    state.sC2 = await connectSocket(state.tC);
    const deniedAck = await new Promise((resolve)=>state.sC2.emit("conversation:join",{conversationId:state.ab._id}, resolve));
    // try sending/typing as non-member too
    const deniedMsgAck = await new Promise((resolve)=>state.sC2.emit("message:send",{conversationId:state.ab._id, text:"should-not-work"}, resolve));
    const leak = await (async()=>{ let seen=null; const h=(p)=>{ if(String(p?.conversationId)===String(state.ab._id) && p?.message?.text==="probe-secret") seen=p; }; state.sC2.on("message:new",h); await sleep(400); const probe = await new Promise((resolve)=>state.sA.emit("message:send",{conversationId:state.ab._id,text:"probe-secret"}, resolve)); await sleep(1000); state.sC2.off("message:new",h); return {seen, probeOk: probe?.success===true}; })();
    record("11) Unauthorized room access rejected", deniedAck?.success===false && deniedAck?.code==="FORBIDDEN" && deniedMsgAck?.success===false && !leak.seen && leak.probeOk, `joinDenied=${JSON.stringify(deniedAck)} sendDeniedCode=${deniedMsgAck?.code} leaked=${!!leak.seen}`);

    await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000});
    mongoConnected=true;
    const db = mongoose.connection.db;
    const msgDoc = await db.collection("messages").findOne({_id: new mongoose.Types.ObjectId(state.msgId)});
    const probeDoc = await db.collection("messages").findOne({conversation: new mongoose.Types.ObjectId(state.ab._id), text:"probe-secret"});
    record("12) Messages persisted in MongoDB", !!msgDoc && String(msgDoc.conversation)===String(state.ab._id) && msgDoc.text===msgText && !!probeDoc, `msgFound=${!!msgDoc} probeFound=${!!probeDoc}`);

    const listRes = await api(`/conversations/${state.ab._id}/messages?limit=20`,{token:state.tA});
    const found = Array.isArray(listRes.data?.data?.messages) && listRes.data.data.messages.some(m=>m._id===state.msgId);
    record("REST API still works after socket tests", listRes.status===200 && found, `status=${listRes.status} foundSentMessage=${found}`);

    // cleanup
    try{state.sA?.disconnect();}catch{} try{state.sB?.disconnect();}catch{} try{state.sC?.disconnect();}catch{} try{state.sC2?.disconnect();}catch{}
    const userIds=[state.A?._id,state.B?._id,state.C?._id].filter(Boolean).map(id=>new mongoose.Types.ObjectId(id));
    const convoIds=[state.ab?._id,state.ac?._id].filter(Boolean).map(id=>new mongoose.Types.ObjectId(id));
    const delMsgs = await db.collection("messages").deleteMany({conversation:{$in:convoIds}});
    const delConvos = await db.collection("conversations").deleteMany({_id:{$in:convoIds}});
    const delUsers = await db.collection("users").deleteMany({_id:{$in:userIds}});
    record("13) Cleanup test users/sockets/db connections", true, `deletedMessages=${delMsgs.deletedCount} deletedConversations=${delConvos.deletedCount} deletedUsers=${delUsers.deletedCount}`);

  } catch (e) {
    record("Test execution error", false, e?.stack || e?.message || String(e));
    // best-effort cleanup on error
    try{state.sA?.disconnect();}catch{} try{state.sB?.disconnect();}catch{} try{state.sC?.disconnect();}catch{} try{state.sC2?.disconnect();}catch{}
    try{
      if(!mongoConnected && process.env.MONGODB_URI){ await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000}); mongoConnected=true; }
      if(mongoConnected){ const db=mongoose.connection.db; const userIds=[state.A?._id,state.B?._id,state.C?._id].filter(Boolean).map(id=>new mongoose.Types.ObjectId(id)); const convoIds=[state.ab?._id,state.ac?._id].filter(Boolean).map(id=>new mongoose.Types.ObjectId(id)); if(convoIds.length) await db.collection("messages").deleteMany({conversation:{$in:convoIds}}); if(convoIds.length) await db.collection("conversations").deleteMany({_id:{$in:convoIds}}); if(userIds.length) await db.collection("users").deleteMany({_id:{$in:userIds}}); record("Cleanup after error", true); }
    }catch(cleanErr){ record("Cleanup after error", false, cleanErr.message); }
  } finally {
    try{ if(mongoConnected) await mongoose.disconnect(); }catch{}
    const pass = results.filter(r=>r.pass).length;
    const fail = results.filter(r=>!r.pass).length;
    console.log("\n=== SUMMARY ===");
    for(const r of results) console.log(`${r.pass?"PASS":"FAIL"} - ${r.name}${r.detail?` (${r.detail})`:""}`);
    console.log(`TOTAL ${pass} PASS / ${fail} FAIL`);
    fs.writeFileSync("scripts/socket-test-result.json", JSON.stringify({pass,fail,results}, null, 2));
  }
}

main().catch(async (e)=>{ console.error("FATAL", e); try{await mongoose.disconnect();}catch{} process.exit(1); });
