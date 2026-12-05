// Browser test with a fake wallet and fake Arc RPC. Run: node test/e2e.cjs (needs Chrome; set CHROME to override).
// Leaves its working folder in the system temp directory.
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process'), { pathToFileURL } = require('url');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-'));

const mock = `<script>
const A='0x'+'11'.repeat(20),sent=()=>JSON.parse(localStorage.getItem('tx')||'null');
const mode=new URLSearchParams(location.search).get('mode');
if(mode!=='nowallet')window.ethereum={request:async({method,params})=>{if(method==='eth_requestAccounts')return[A];if(method==='eth_accounts')return[];if(method==='eth_chainId')return '0x4cef52';if(method==='eth_sendTransaction'){localStorage.setItem('tx',JSON.stringify(params[0]));return '0xabc'}return null}};
window.fetch=async(u,o)=>{const{method}=JSON.parse(o.body),t=sent();let result;
if(method==='eth_blockNumber')result='0x64';
if(method==='eth_getLogs')result=t?[{transactionHash:'0xabc',data:'0x'+t.data.slice(74,138)}]:[];
if(method==='eth_getTransactionByHash')result={input:mode==='wrongid'?t.data.slice(0,-32)+'0'.repeat(32):t.data};
return{json:async()=>({result})}};
const out={};const done=()=>{const p=document.createElement('pre');p.id='out';p.textContent=btoa(JSON.stringify(out));document.body.append(p)};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),el=i=>document.getElementById(i);
addEventListener('load',async()=>{await wait(100);
if(!location.hash){el('login').click();await wait(100);out.login=el('login').textContent;out.to=el('to').value;
if(mode==='nowallet'){out.msg=el('lm').textContent;return done()}
el('name').value='<img src=x onerror=1>';el('item').value='Agbada';el('amt').value='12.5';sessionStorage.setItem('first',JSON.stringify(out));el('f').requestSubmit();return}
Object.assign(out,JSON.parse(sessionStorage.getItem('first')||'{}'));await wait(200);
out.before=el('s').textContent;out.injected=!!document.querySelector('img');el('pay').click();await wait(7000);
out.after=el('s').textContent;out.data=(sent()||{}).data;out.txTo=(sent()||{}).to;out.id=JSON.parse(decodeURIComponent(location.hash.slice(1))).id;done()});
</script>`;

const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace('<script>', () => mock + '<script>');
const file = path.join(dir, 't.html');
fs.writeFileSync(file, page);

function run(mode) {
  const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--user-data-dir=' + path.join(dir, 'p-' + mode),
    '--virtual-time-budget=20000', '--dump-dom', pathToFileURL(file).href + '?mode=' + mode],
    { encoding: 'utf8', timeout: 90000, stdio: ['ignore', 'pipe', 'ignore'] });
  const m = dom.match(/<pre id="out">([^<]*)</);
  if (!m) throw Error('no result for ' + mode);
  return JSON.parse(Buffer.from(m[1], 'base64').toString());
}

let fail = 0;
const check = (name, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) fail = 1; };
const a = run('ok');
check('sign-in shows address', a.login.startsWith('Signed in: 0x1111'));
check('sign-in fills wallet field', a.to === '0x' + '11'.repeat(20));
check('invoice starts unpaid', a.before === 'Not paid yet');
check('customer text is not run as HTML', a.injected === false);
check('payment goes to USDC contract', a.txTo === '0x3600000000000000000000000000000000000000');
check('payment data: payee, 12.5 USDC, invoice id',
  a.data === '0xa9059cbb' + '11'.repeat(20).padStart(64, '0') + (12500000).toString(16).padStart(64, '0') + a.id);
check('invoice shows PAID', a.after === 'PAID');
check('payment with another invoice id stays unpaid', run('wrongid').after === 'Not paid yet');
check('no wallet: offers MetaMask app', run('nowallet').msg.includes('Open in MetaMask app'));
process.exit(fail);
