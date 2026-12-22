import mineflayer from 'mineflayer';
import express from 'express';
const app = express();
let viewerStatus='Aguardando conexão';

let bot, wanted=false, status='Desligado', retry, movement;
let host='brservidor.seedloaf.gg', port;
function start(){
 if(bot || !wanted) return;
 if(!process.env.BOT_PASSWORD){status='Configure BOT_PASSWORD';wanted=false;return;}
 status='Conectando';
 try {
 const b=mineflayer.createBot({host,...(port?{port}:{}),username:'Bot24H',auth:'offline',...(process.env.MC_VERSION?{version:process.env.MC_VERSION}:{})});
 bot=b;
 b.on('messagestr',msg=>{
 if(/\/register\b/i.test(msg)) b.chat('/register '+process.env.BOT_PASSWORD+' '+process.env.BOT_PASSWORD);
 else if(/\/login\b/i.test(msg)) b.chat('/login '+process.env.BOT_PASSWORD);
 });
 b.once('spawn',()=>{status='Conectado';
 (async()=>{try{const mod=await import('prismarine-viewer');if(bot!==b)return;const view=mod.mineflayer||mod.default.mineflayer;view(b,{port:3001,firstPerson:true,viewDistance:4});viewerStatus='Tela iniciada';}catch(e){viewerStatus='Visualizador indisponível: '+e.message;}})();
 if(process.env.ALLOW_MOVEMENT==='true') movement=setInterval(()=>{if(bot!==b)return;b.setControlState('forward',true);setTimeout(()=>{if(bot===b)b.setControlState('forward',false)},500)},20000);});
 b.on('error',()=>{status='Erro de conexão';});
 b.once('end',()=>{clearInterval(movement);try{b.viewer?.close();}catch{}viewerStatus='Aguardando conexão';if(bot===b)bot=null;status='Desconectado';if(wanted)retry=setTimeout(start,30000);});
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
app.get('/status',(req,res)=>res.json({status,viewerStatus,host,port}));
app.post('/start',(req,res)=>{if(bot||wanted)return res.sendStatus(409);const address=String(req.body?.address||host).trim();const match=/^([a-zA-Z0-9.-]+)(?::([0-9]{1,5}))?$/.exec(address);if(!match|| (match[2] && (+match[2]<1||+match[2]>65535)))return res.sendStatus(400);host=match[1];port=match[2]?+match[2]:undefined;wanted=true;start();res.sendStatus(204)});
app.post('/stop',(req,res)=>{wanted=false;clearTimeout(retry);clearInterval(movement);if(bot)bot.quit();status='Desligado';res.sendStatus(204)});
app.get('/',(req,res)=>res.send(`<!doctype html><html lang="pt"><meta charset="utf-8"><title>Bot24H</title><style>body{background:#101827;color:white;font:18px system-ui;max-width:1000px;margin:80px auto;padding:20px}button{padding:14px;margin:8px;border-radius:8px;cursor:pointer}</style><h1>Bot24H</h1><label for="server">IP do servidor Minecraft</label><p><input id="server" value="brservidor.seedloaf.gg" placeholder="servidor:25565" style="padding:12px;width:80%"></p><p id="status">Consultando...</p><button onclick="control('start')">Ligar</button><button onclick="control('stop')">Desligar</button><h2>Comandos do Minecraft</h2><form id="cmd"><input id="command" maxlength="256" placeholder="/spawn" required style="padding:12px;width:65%"><button>Enviar</button></form><p id="result"></p><h2>Tela do Minecraft</h2><p id="viewerStatus">Aguardando conexão</p><button onclick="document.getElementById(\'view\').src=\'http://localhost:3001\'">Abrir tela 3D</button><iframe id="view" title="Minecraft" style="width:100%;height:520px;border:1px solid #475569;background:#080e18"></iframe><script>document.getElementById('cmd').onsubmit=async e=>{e.preventDefault();const input=document.getElementById('command');try{const r=await fetch('/command',{method:'POST',headers:{'Content-Type':'application/json','x-bot-control':'1'},body:JSON.stringify({command:input.value})});document.getElementById('result').textContent=(await r.json()).message;if(r.ok)input.value='';}catch{document.getElementById('result').textContent='Erro de conexão com o painel';}};async function refresh(){const s=await (await fetch('/status')).json();document.getElementById('status').textContent=s.status;document.getElementById('viewerStatus').textContent=s.viewerStatus}async function control(a){const r=await fetch('/'+a,{method:'POST',headers:{'x-bot-control':'1','Content-Type':'application/json'},body:JSON.stringify({address:document.getElementById('server').value})});if(!r.ok)alert('Desligue o bot antes de trocar o IP e confira o endereço.');refresh()}refresh();setInterval(refresh,2000)</script></html>`));
app.listen(3000,'127.0.0.1',()=>console.log('Painel: http://localhost:3000'));
