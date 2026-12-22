import mineflayer from 'mineflayer';
import express from 'express';
const app = express();
let bot, wanted=false, status='Desligado', retry, movement;
const host='brservidor.seedloaf.gg';
function start(){
 if(bot || !wanted) return;
 if(!process.env.BOT_PASSWORD){status='Configure BOT_PASSWORD';wanted=false;return;}
 status='Conectando';
 try {
 const b=mineflayer.createBot({host,username:'Bot24H',auth:'offline',...(process.env.MC_VERSION?{version:process.env.MC_VERSION}:{})});
 bot=b;
 b.on('messagestr',msg=>{
 if(/\/register\b/i.test(msg)) b.chat('/register '+process.env.BOT_PASSWORD+' '+process.env.BOT_PASSWORD);
 else if(/\/login\b/i.test(msg)) b.chat('/login '+process.env.BOT_PASSWORD);
 });
 b.once('spawn',()=>{status='Conectado'; if(process.env.ALLOW_MOVEMENT==='true') movement=setInterval(()=>{if(bot!==b)return;b.setControlState('forward',true);setTimeout(()=>{if(bot===b)b.setControlState('forward',false)},500)},20000);});
 b.on('error',()=>{status='Erro de conexão';});
 b.once('end',()=>{clearInterval(movement);if(bot===b)bot=null;status='Desconectado';if(wanted)retry=setTimeout(start,30000);});
 }catch(e){status='Erro de configuração ou versão';wanted=false;}
}
app.use((req,res,next)=>{if(req.method==='POST' && req.headers['x-bot-control']!=='1')return res.sendStatus(403);next();});
app.use(express.json({limit:'2kb'}));
app.post('/command',(req,res)=>{
 const command=req.body?.command;
 if(!bot || status!=='Conectado')return res.status(409).json({message:'Bot desconectado'});
 if(typeof command!=='string'||!command.trim()||command.length>256||/[\r\n]/.test(command))return res.status(400).json({message:'Comando inválido'});
 try{bot.chat(command.trim());res.json({message:'Enviado ao servidor'});}catch{res.status(500).json({message:'Falha ao enviar'});}
});
app.get('/status',(req,res)=>res.json({status}));
app.post('/start',(req,res)=>{wanted=true;start();res.sendStatus(204)});
app.post('/stop',(req,res)=>{wanted=false;clearTimeout(retry);clearInterval(movement);if(bot)bot.quit();status='Desligado';res.sendStatus(204)});
app.get('/',(req,res)=>res.send(`<!doctype html><html lang="pt"><meta charset="utf-8"><title>Bot24H</title><style>body{background:#101827;color:white;font:18px system-ui;max-width:500px;margin:80px auto;padding:20px}button{padding:14px;margin:8px;border-radius:8px;cursor:pointer}</style><h1>Bot24H</h1><p>brservidor.seedloaf.gg</p><p id="status">Consultando...</p><button onclick="control('start')">Ligar</button><button onclick="control('stop')">Desligar</button><h2>Comandos do Minecraft</h2><form id="cmd"><input id="command" maxlength="256" placeholder="/spawn" required style="padding:12px;width:65%"><button>Enviar</button></form><p id="result"></p><script>document.getElementById('cmd').onsubmit=async e=>{e.preventDefault();const input=document.getElementById('command');try{const r=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json','x-bot-control':'1'},body:JSON.stringify({command:input.value})});document.getElementById('result').textContent=(await r.json()).message;if(r.ok)input.value='';}catch{document.getElementById('result').textContent='Erro de conexão com o painel';}};async function refresh(){document.getElementById('status').textContent=(await (await fetch('/status')).json()).status}async function control(a){await fetch('/'+a,{method:'POST',headers:{'x-bot-control':'1'}});refresh()}refresh();setInterval(refresh,2000)</script></html>`));
app.listen(3000,'0.0.0.0',()=>console.log('Painel: http://localhost:3000'));
