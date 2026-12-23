/* Compass — life companion. One codebase for Windows/macOS (Electron), Android and iPhone (Capacitor),
   a plain browser, and Claude artifacts. Everything is rendered from plain data in `S`. */
(function(){
'use strict';
const APP_VERSION='1.0.0';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseYmd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const dayDiff=(a,b)=>Math.round((parseYmd(b)-parseYmd(a))/864e5);
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o??{}));
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'');
const fmt=(s,o={day:'numeric',month:'short'})=>{if(!isDate(s))return'';const d=parseYmd(s);if(d.getFullYear()!==new Date().getFullYear())o={...o,year:'numeric'};return d.toLocaleDateString(undefined,o)};
const col=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#a69581';
const toMin=s=>{const m=String(s||'').match(/^(\d{1,2}):(\d{2})/);return m?Math.min(23,+m[1])*60+Math.min(59,+m[2]):0};
const hm=m=>`${pad(Math.floor(((m%1440)+1440)%1440/60))}:${pad(((m%60)+60)%60)}`;
const dur=m=>m>=60?`${Math.floor(m/60)}h${m%60?' '+m%60+'m':''}`:`${Math.max(0,m)}m`;
const getP=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);
function setP(o,p,v){const ks=p.split('.');let a=o;for(let i=0;i<ks.length-1;i++){const k=ks[i];if(a[k]==null||typeof a[k]!=='object')a[k]=/^\d+$/.test(ks[i+1])?[]:{};a=a[k]}a[ks[ks.length-1]]=v}
function arrP(o,p){let a=getP(o,p);if(!Array.isArray(a)){a=[];setP(o,p,a)}return a}
const plural=(n,w,ws)=>`${n} ${n===1?w:(ws||w+'s')}`;
const ALL=[0,1,2,3,4,5,6];
const DAYN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

/* ---------- where are we running? ---------- */
const CAPX=window.capacitorExports||null;
const NATIVE=!!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());
const ELN=window.compassNative||null;
const IN_CLAUDE=!!(window.claude&&typeof window.claude.use==='function');
const PLATFORM=NATIVE?window.Capacitor.getPlatform():ELN?'desktop':IN_CLAUDE?'claude':'web';
const PLG={};
const plug=n=>{if(!NATIVE||!CAPX?.registerPlugin)return null;try{return PLG[n]||(PLG[n]=CAPX.registerPlugin(n))}catch{return null}};
if(ELN){document.body.classList.add('el',ELN.platform==='darwin'?'mac':'win')}

/* ---------- constants ---------- */
const DEF_AREAS=[
 {id:'health',name:'Health',color:'#f6dd86',hint:'Body, sleep, movement, food'},
 {id:'mind',name:'Mind',color:'#e8a59a',hint:'Stress, mood, rest, inner calm'},
 {id:'career',name:'Career',color:'#f0a04b',hint:'Work, business, craft'},
 {id:'money',name:'Money',color:'#c9b25a',hint:'Income, savings, debt, security'},
 {id:'people',name:'People',color:'#de7d62',hint:'Partner, family, friends'},
 {id:'learn',name:'Learning',color:'#eadbbd',hint:'Skills, reading, growth'},
 {id:'fun',name:'Fun',color:'#c98a55',hint:'Play, hobbies, adventure'},
 {id:'purpose',name:'Purpose',color:'#a7bb8f',hint:'Meaning, faith, giving back'}];
const OLDC={health:['#f05d4a','#f8e38b'],mind:['#8b7cf6'],career:['#2f80ed'],money:['#d99a00'],people:['#e44d8a'],learn:['#119d9d'],fun:['#ff8a2a'],purpose:['#4f9d5d']};
const PAL=DEF_AREAS.map(a=>a.color);
const PROMPTS=['What gave you energy today?','What was one small win today?','What would make tomorrow one percent better?','Who did you connect with today, and how did it feel?','What did you learn today?','What are you grateful for right now?','Where did your time go today, and was it worth it?'];
const MOOD=['Rough','Low','Okay','Good','Great'],ENERGY=['Drained','Low','Steady','High','Buzzing'];
const SIZES={step:'Step',stretch:'Stretch',moonshot:'Moonshot'};
const CURS=['KES','USD','EUR','GBP','UGX','TZS','RWF','ETB','NGN','ZAR','GHS','EGP','MAD','INR','AED','SAR','CAD','AUD','JPY','CNY'];
const MODELS=[['claude-sonnet-5-5','Claude Sonnet 5.5 · balanced'],['claude-opus-5-5','Claude Opus 5.5 · deepest thinking'],['claude-haiku-5-5','Claude Haiku 5.5 · fastest, cheapest']];
const COLS=['goals','habits','wheel','checkins','journal','routine','daylog','study','gymPlans','gymLogs','biz','pots','partnerLog','trips','prefs'];

/* ---------- icons & illustrations ---------- */
const P={home:'<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',day:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',goals:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',habits:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 12l3 3 5-6"/>',wheel:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',journal:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',study:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v5"/>',gym:'<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',business:'<path d="M4 10l1-5h14l1 5"/><path d="M4 10c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3"/><path d="M5 13v7h14v-7M10 20v-4h4v4"/>',savings:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',partner:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',travel:'<path d="M21 4L3 11l7 2 2 7z"/><path d="M10 13l5-5"/>',setup:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',modes:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[k]||''}</svg>`;
const ck='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const G='#e2a654',Y='#f6dd86',B='#6f5239',D='#2a2018',D2='#33271d',INK='#f5ecdd';
const ILL={
 study:`<svg viewBox="0 0 200 140" aria-hidden="true"><ellipse cx="100" cy="128" rx="74" ry="6" fill="#000" opacity=".35"/><rect x="38" y="98" width="124" height="24" rx="5" fill="${B}"/><rect x="38" y="98" width="124" height="5" rx="2" fill="#8c6a4a"/><path d="M148 103v15" stroke="${G}" stroke-width="3"/><g transform="rotate(-3 104 86)"><rect x="50" y="74" width="108" height="24" rx="5" fill="#c9873f"/><rect x="50" y="74" width="108" height="5" rx="2" fill="#e2a654"/><path d="M62 80v14M68 80v14" stroke="${D}" stroke-width="2" opacity=".5"/></g><g transform="rotate(2 100 62)"><rect x="44" y="52" width="112" height="22" rx="5" fill="${D2}"/><rect x="44" y="52" width="112" height="4" rx="2" fill="#4a3a2b"/><path d="M140 56v14" stroke="${Y}" stroke-width="2.5"/></g><path d="M58 38 L102 20 L146 38 L102 56Z" fill="${Y}"/><path d="M58 38 L102 20 L102 56Z" fill="#fbe9a6"/><path d="M76 45v11c14 8 38 8 52 0V45" fill="${G}"/><path d="M146 38v18" stroke="${Y}" stroke-width="2"/><circle cx="146" cy="59" r="3.5" fill="${Y}"/></svg>`,
 gym:`<svg viewBox="0 0 200 140" aria-hidden="true"><defs><radialGradient id="kb" cx=".35" cy=".35"><stop offset="0" stop-color="#f0c066"/><stop offset=".6" stop-color="#b9772f"/><stop offset="1" stop-color="#6f4a24"/></radialGradient></defs><ellipse cx="100" cy="128" rx="72" ry="6" fill="#000" opacity=".35"/><rect x="20" y="118" width="160" height="8" rx="4" fill="${D2}"/><path d="M78 66 C74 30 126 30 122 66" fill="none" stroke="#8c6a4a" stroke-width="12" stroke-linecap="round"/><path d="M80 60 C78 36 122 36 120 60" fill="none" stroke="${G}" stroke-width="3" opacity=".6"/><circle cx="100" cy="88" r="34" fill="url(#kb)"/><ellipse cx="88" cy="76" rx="10" ry="6" fill="#fff3cf" opacity=".5" transform="rotate(-30 88 76)"/><rect x="88" y="114" width="24" height="6" rx="3" fill="#4a3220"/><g transform="translate(140 100)"><rect x="-4" y="6" width="34" height="5" rx="2.5" fill="#8c6a4a"/><rect x="-6" y="0" width="8" height="17" rx="3" fill="${G}"/><rect x="24" y="0" width="8" height="17" rx="3" fill="${G}"/></g></svg>`,
 business:`<svg viewBox="0 0 200 140" aria-hidden="true"><ellipse cx="100" cy="128" rx="78" ry="6" fill="#000" opacity=".35"/><rect x="36" y="56" width="128" height="68" rx="4" fill="${D2}"/><rect x="36" y="56" width="128" height="6" fill="#4a3a2b"/><path d="M30 40h140l-6 20H36z" fill="#4a3a2b"/>${[0,1,2,3,4,5,6].map(i=>`<path d="M${36+i*18.3} 56 q9.15 12 18.3 0V40h-18.3z" fill="${i%2?B:Y}"/>`).join('')}<rect x="50" y="76" width="50" height="34" rx="3" fill="#f0c066" opacity=".9"/><rect x="50" y="76" width="50" height="34" rx="3" fill="none" stroke="#4a3a2b" stroke-width="3"/><path d="M75 76v34M50 93h50" stroke="#4a3a2b" stroke-width="2"/><rect x="114" y="76" width="34" height="48" rx="3" fill="${B}"/><circle cx="141" cy="101" r="2.5" fill="${Y}"/><rect x="66" y="22" width="68" height="16" rx="3" fill="${G}"/><path d="M82 30h36" stroke="${D}" stroke-width="3" stroke-linecap="round"/></svg>`,
 savings:`<svg viewBox="0 0 200 140" aria-hidden="true"><ellipse cx="100" cy="128" rx="60" ry="6" fill="#000" opacity=".35"/><rect x="66" y="26" width="68" height="14" rx="5" fill="${B}"/><path d="M62 48c0-6 4-8 8-8h60c4 0 8 2 8 8v64c0 8-6 12-12 12H74c-6 0-12-4-12-12z" fill="${G}" opacity=".12" stroke="${G}" stroke-width="3"/>${[0,1,2,3,4].map(i=>`<ellipse cx="${100+(i%2?6:-4)}" cy="${112-i*11}" rx="24" ry="7" fill="${i%2?'#c9873f':Y}" stroke="#8a5a28" stroke-width="1.5"/>`).join('')}<path d="M72 52v50" stroke="#fff3cf" stroke-width="4" stroke-linecap="round" opacity=".35"/><circle cx="150" cy="22" r="11" fill="${Y}" stroke="#8a5a28" stroke-width="1.5"/><path d="M150 16v12M146 19h6a2 2 0 0 1 0 4h-4a2 2 0 0 0 0 4h6" stroke="#8a5a28" stroke-width="1.5" fill="none"/></svg>`,
 partner:`<svg viewBox="0 0 200 140" aria-hidden="true"><ellipse cx="100" cy="128" rx="80" ry="6" fill="#000" opacity=".35"/><path d="M40 70h44v40c0 8-6 14-14 14H54c-8 0-14-6-14-14z" fill="${Y}"/><path d="M84 80h6a10 10 0 0 1 0 20h-6" fill="none" stroke="${Y}" stroke-width="5"/><path d="M40 70h44v8H40z" fill="#fbe9a6"/><path d="M112 74h44v36c0 8-6 14-14 14h-16c-8 0-14-6-14-14z" fill="${B}"/><path d="M156 84h6a10 10 0 0 1 0 20h-6" fill="none" stroke="${B}" stroke-width="5"/><path d="M112 74h44v7h-44z" fill="#8c6a4a"/><path d="M98 52c-10-8-20-2-18 8 2 9 18 18 18 18s16-9 18-18c2-10-8-16-18-8z" fill="#de7d62"/><path d="M62 62c-4-8 4-12 0-20M134 66c-4-8 4-12 0-20" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" opacity=".4"/></svg>`,
 travel:`<svg viewBox="0 0 200 140" aria-hidden="true"><ellipse cx="96" cy="128" rx="60" ry="6" fill="#000" opacity=".35"/><path d="M78 46v-10c0-4 3-6 6-6h24c3 0 6 2 6 6v10" fill="none" stroke="#8c6a4a" stroke-width="6"/><rect x="52" y="46" width="88" height="76" rx="10" fill="${G}"/><rect x="52" y="46" width="88" height="10" rx="5" fill="#f0c066"/><path d="M74 46v76M118 46v76" stroke="#8a5a28" stroke-width="4"/><circle cx="96" cy="84" r="11" fill="${D2}"/><path d="M90 84h12M96 78v12" stroke="${Y}" stroke-width="2"/><rect x="58" y="96" width="12" height="16" rx="3" fill="#de7d62"/><path d="M146 30c20-10 34 4 40-6" fill="none" stroke="${Y}" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/><path d="M186 16l-16 6 5 2 2 5z" fill="${Y}"/></svg>`,
 goals:`<svg viewBox="0 0 200 140" aria-hidden="true"><path d="M0 130 C40 112 70 80 110 60 C140 46 170 56 200 70 V140 H0Z" fill="${D2}"/><path d="M110 60 C140 46 170 56 200 70 V140 H140 C150 110 140 80 110 60Z" fill="#3d2f22"/><path d="M20 132 C50 120 70 104 92 86 C100 79 106 70 112 62" fill="none" stroke="${Y}" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/><path d="M112 62V18" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M112 20h36l-8 9 8 9h-36z" fill="${G}"/><circle cx="160" cy="26" r="2" fill="${Y}"/><circle cx="40" cy="30" r="1.5" fill="${Y}"/></svg>`,
 habits:`<svg viewBox="0 0 200 140" aria-hidden="true"><ellipse cx="100" cy="128" rx="70" ry="6" fill="#000" opacity=".35"/><rect x="42" y="28" width="116" height="96" rx="12" fill="${D2}"/><rect x="42" y="28" width="116" height="22" rx="10" fill="${G}"/><path d="M70 22v14M130 22v14" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${[0,1,2,3,4,5,6,7,8].map(i=>{const x=58+(i%3)*30,y=62+Math.floor(i/3)*20;return i<7?`<circle cx="${x+8}" cy="${y+6}" r="8" fill="${i===6?'none':Y}" stroke="${Y}" stroke-width="2"/>${i<6?`<path d="M${x+4} ${y+6}l3 3 5-6" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`:''}`:`<circle cx="${x+8}" cy="${y+6}" r="8" fill="none" stroke="#5a4634" stroke-width="2"/>`}).join('')}</svg>`,
 journal:`<svg viewBox="0 0 200 140" aria-hidden="true"><ellipse cx="100" cy="128" rx="78" ry="6" fill="#000" opacity=".35"/><path d="M100 40 C80 30 52 30 32 36 V118 C52 112 80 112 100 122Z" fill="${INK}"/><path d="M100 40 C120 30 148 30 168 36 V118 C148 112 120 112 100 122Z" fill="#e9dcc6"/><path d="M100 40V122" stroke="#c9b08a" stroke-width="2"/>${[0,1,2,3,4].map(i=>`<path d="M44 ${56+i*12} C60 ${53+i*12} 78 ${53+i*12} 90 ${56+i*12}" stroke="#bda788" stroke-width="2" fill="none"/>`).join('')}<path d="M112 58 C126 54 142 54 154 58" stroke="#bda788" stroke-width="2" fill="none"/><g transform="rotate(35 150 80)"><rect x="144" y="40" width="10" height="66" rx="3" fill="${G}"/><path d="M144 106l5 12 5-12z" fill="#8a5a28"/></g></svg>`,
 day:`<svg viewBox="0 0 200 140" aria-hidden="true"><defs><radialGradient id="sg"><stop offset="0" stop-color="${Y}" stop-opacity=".5"/><stop offset="1" stop-color="${Y}" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="92" r="70" fill="url(#sg)"/><circle cx="100" cy="92" r="30" fill="${Y}"/>${[...Array(9)].map((_,i)=>{const a=Math.PI+i*Math.PI/8;return `<path d="M${100+40*Math.cos(a)} ${92+40*Math.sin(a)} L${100+52*Math.cos(a)} ${92+52*Math.sin(a)}" stroke="${G}" stroke-width="4" stroke-linecap="round"/>`}).join('')}<rect x="0" y="92" width="200" height="48" fill="#17120d"/><path d="M20 102h160M44 114h112M70 126h60" stroke="${G}" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg>`,
 wheel:`<svg viewBox="0 0 200 140" aria-hidden="true"><g transform="translate(100 72)">${DEF_AREAS.map((a,i)=>{const n=8,r=[46,38,52,30,56,42,36,48][i],a0=-Math.PI/2-Math.PI/n+i*2*Math.PI/n+.05,a1=a0+2*Math.PI/n-.1,p=(r2,an)=>`${r2*Math.cos(an)} ${r2*Math.sin(an)}`;return `<path d="M${p(10,a0)} L${p(r,a0)} A${r} ${r} 0 0 1 ${p(r,a1)} L${p(10,a1)} A10 10 0 0 0 ${p(10,a0)}Z" fill="${a.color}"/>`}).join('')}<circle r="8" fill="${G}"/></g></svg>`,
 setup:`<svg viewBox="0 0 200 140" aria-hidden="true"><circle cx="100" cy="70" r="50" fill="none" stroke="${G}" stroke-width="6"/><circle cx="100" cy="70" r="40" fill="none" stroke="${G}" stroke-width="2" stroke-dasharray="2 8" opacity=".6"/><path d="M100 30 L110 70 L100 110 L90 70Z" fill="${Y}"/><path d="M100 30 L110 70 L90 70Z" fill="#fff3cf"/><circle cx="100" cy="70" r="5" fill="${D}"/></svg>`
};
function climbArt(p,label){
 const pk=`M300 420 C380 344 446 270 516 196 C552 158 580 124 606 98 C632 120 656 150 688 184 C752 250 830 330 900 392 V420Z`;
 const trail='M262 416 C330 398 372 378 410 360 C452 340 480 312 504 278 C526 248 544 220 568 184 C584 160 596 130 606 100';
 const stars=[[80,60],[150,36],[230,80],[330,30],[410,70],[470,26],[820,40],[860,110],[760,24],[280,120],[40,130]];
 return `<svg id="climb" viewBox="0 0 900 420" preserveAspectRatio="xMaxYMax slice" role="img" aria-label="A trail climbing a mountain, showing ${esc(label)}">
 <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c140d"/><stop offset="1" stop-color="#2b1e12"/></linearGradient>
 <radialGradient id="sunG" cx=".4" cy=".35"><stop offset="0" stop-color="#fff3c8"/><stop offset=".6" stop-color="${Y}"/><stop offset="1" stop-color="${G}"/></radialGradient>
 <radialGradient id="glowG"><stop offset="0" stop-color="#f2c46d" stop-opacity=".45"/><stop offset="1" stop-color="#f2c46d" stop-opacity="0"/></radialGradient>
 <linearGradient id="pkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2b1d"/><stop offset="1" stop-color="#1a130d"/></linearGradient>
 <linearGradient id="litG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b4f33"/><stop offset="1" stop-color="#2a1f15"/></linearGradient>
 <clipPath id="pkC"><path d="${pk}"/></clipPath></defs>
 <rect width="900" height="420" fill="url(#sky)"/>
 ${stars.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1.2:1.8}" fill="${Y}" opacity="${.25+(i%4)*.12}"/>`).join('')}
 <circle cx="760" cy="118" r="170" fill="url(#glowG)"/><circle cx="760" cy="118" r="44" fill="url(#sunG)"/>
 <path d="M0 330 L90 280 L160 300 L250 236 L330 274 L420 210 L470 238 L540 196 L640 250 L720 214 L820 262 L900 236 V420 H0Z" fill="#2a1f16" opacity=".9"/>
 <path d="M0 360 C80 330 140 340 210 312 C270 290 320 300 370 284 L420 300 V420 H0Z" fill="#221912"/>
 <path d="${pk}" fill="url(#pkG)"/>
 <g clip-path="url(#pkC)"><path d="M606 98 C632 120 656 150 688 184 C752 250 830 330 900 392 V420 H660 C672 330 650 230 606 98Z" fill="url(#litG)" opacity=".95"/><path d="M606 98 C598 106 590 114 581 123 L591 121 L598 130 L606 119 L614 130 L622 121 L633 125 C623 115 615 106 606 98Z" fill="#fff6dc" opacity=".93"/><path d="M606 98 C615 106 623 115 633 125 L622 121 L614 130 L606 119Z" fill="#e9d9bd"/></g>
 <path d="M606 98 C632 120 656 150 688 184 C752 250 830 330 900 392" fill="none" stroke="${Y}" stroke-width="2" opacity=".35"/>
 <path d="M0 404 C120 376 230 392 330 404 C430 418 520 388 640 400 C760 412 840 392 900 396 V420 H0Z" fill="#120d09"/>
 <path id="trail" d="${trail}" fill="none" stroke="${Y}" stroke-width="2.5" stroke-dasharray="1 9" stroke-linecap="round" opacity=".7"/>
 <path class="rf" d="${trail}" pathLength="100" fill="none" stroke="${Y}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${Math.round(p*100)} 100" ${p>0.005?'':'stroke-opacity="0"'}/>
 <path d="M606 98 V60" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M607 61h30l-7 8 7 8h-30z" fill="${G}"/>
 <g id="climbMark" transform="translate(262 416)"><circle r="16" fill="${Y}" class="pulse"/><circle r="8" fill="${Y}" stroke="#1a130d" stroke-width="3"/>
  <g transform="translate(14 -34)"><rect x="0" y="0" width="${16+label.length*7.4}" height="26" rx="13" fill="${Y}"/><text x="${8+label.length*3.7}" y="17.5" text-anchor="middle" class="climb-tag">${esc(label)}</text></g></g>
 </svg>`;
}
function sunArc(wm,sm,nm,bl,log,isToday){
 const W=600,H=200,cx=300,cy=176,rx=250,ry=136,f=Math.max(0,Math.min(1,(nm-wm)/Math.max(1,sm-wm))),pt=t=>{const a=Math.PI-t*Math.PI;return[cx+rx*Math.cos(a),cy-ry*Math.sin(a)]};
 const [sx,sy]=pt(f),up=isToday&&nm>=wm&&nm<=sm;
 const ticks=bl.map(x=>{const t=(x.a-wm)/Math.max(1,sm-wm);if(t<0||t>1)return'';const[x1,y1]=pt(t);const done=isToday&&log.done?.[x.id];return `<circle cx="${x1}" cy="${y1}" r="${done?5:4}" fill="${done?Y:'#1a130d'}" stroke="${col(areaOf(x.b.area).color)}" stroke-width="2"/>`}).join('');
 return `<svg class="sunarc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your day as a sun arc from wake to sleep">
 <defs><radialGradient id="sa"><stop offset="0" stop-color="${Y}" stop-opacity=".55"/><stop offset="1" stop-color="${Y}" stop-opacity="0"/></radialGradient><linearGradient id="arcG" x1="0" x2="1"><stop offset="0" stop-color="${G}" stop-opacity=".2"/><stop offset=".5" stop-color="${Y}"/><stop offset="1" stop-color="#8a6a4a" stop-opacity=".3"/></linearGradient></defs>
 <path d="M${cx-rx} ${cy} A${rx} ${ry} 0 0 1 ${cx+rx} ${cy}" fill="none" stroke="url(#arcG)" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round"/>
 ${up?`<path d="M${cx-rx} ${cy} A${rx} ${ry} 0 0 1 ${sx} ${sy}" fill="none" stroke="${Y}" stroke-width="3" stroke-linecap="round"/>`:''}
 <path d="M20 ${cy}H580" stroke="#3a2c1f" stroke-width="2"/>
 ${ticks}
 ${up?`<circle cx="${sx}" cy="${sy}" r="44" fill="url(#sa)"/><circle cx="${sx}" cy="${sy}" r="15" fill="${Y}"/><circle cx="${sx}" cy="${sy}" r="15" fill="none" stroke="#fff3c8" stroke-width="2" opacity=".7"/>`:`<g transform="translate(${nm<wm?cx-rx:cx+rx} ${cy-24})"><circle r="13" fill="none" stroke="${Y}" stroke-width="2"/><path d="M4 -9 A10 10 0 1 0 9 6 A8 8 0 0 1 4 -9Z" fill="${Y}"/></g>`}
 <text x="${cx-rx}" y="${H-2}" text-anchor="middle" fill="#a69581" font-size="14" font-weight="700" font-family="Manrope,sans-serif">${hm(wm)}</text>
 <text x="${cx+rx}" y="${H-2}" text-anchor="middle" fill="#a69581" font-size="14" font-weight="700" font-family="Manrope,sans-serif">${hm(sm)}</text>
 </svg>`;
}

/* ---------- state ---------- */
const S={settings:null};for(const c of COLS)S[c]={};
let mode='loading',db=null,base='',view='today',deferred=false,filter='all',jkind='note',jlimit=40,desk=null,installState='unavailable',sample=null,hasKey=false;
let onbActive=false,dayPick=null,selCourse=null,selBiz=null,selTrip=null,gymPlace='all',ptab='together',pScore=0,onbStep=0,lastClick=null,enterTimer=0,pendingImport=null,keyMsg='';
const openMods=new Set(),AI={},loaded=new Set(),inflight={},queued={};
const pref=k=>S.prefs[k]||{};
const areas=()=>{const a=S.settings?.areas?.length?S.settings.areas:DEF_AREAS;return a.map(x=>{const d=DEF_AREAS.find(y=>y.id===x.id);return d&&OLDC[x.id]?.includes(x.color)?{...x,color:d.color}:x})};
const areaOf=id=>areas().find(a=>a.id===id)||{id:'',name:'No area',color:'#a69581'};
const areaOpts=sel=>areas().map(a=>`<option value="${esc(a.id)}"${a.id===sel?' selected':''}>${esc(a.name)}</option>`).join('')+`<option value=""${!sel?' selected':''}>No area</option>`;
const opts=(list,sel)=>list.map(([v,l])=>`<option value="${esc(v)}"${String(v)===String(sel)?' selected':''}>${esc(l)}</option>`).join('');
const ring=(p,c,size=66)=>`<div class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${p}% done"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" stroke="#33281e"/><circle class="rf" cx="32" cy="32" r="27" pathLength="100" stroke="${c}" stroke-dasharray="${p} 100" ${p?'':'stroke-opacity="0"'}/></svg><b>${p}%</b></div>`;
const cur=()=>S.settings?.currency||'KES';
const money=n=>{n=+n||0;try{return new Intl.NumberFormat(undefined,{style:'currency',currency:cur(),maximumFractionDigits:Math.abs(n)>=1000?0:2}).format(n)}catch{return n.toLocaleString()+' '+cur()}};
const xbtn=(act,attrs,label='Remove')=>`<button type="button" class="x" data-act="${act}" ${attrs} aria-label="${esc(label)}">${ic('x')}</button>`;
const kid=k=>k.replace(/[^\w]/g,'-');
const empty=(ill,text,btns='')=>`<div class="empty"><div class="ill">${ILL[ill]||''}</div><div><p>${text}</p>${btns}</div></div>`;
const hasAnyData=()=>!!S.settings||COLS.some(c=>Object.keys(S[c]).length);

/* ---------- storage ---------- */
const LS='compass-v1';
const Store={
 async load(){
  if(ELN){try{return await ELN.load()}catch{return null}}
  if(NATIVE){try{const r=await plug('Preferences').get({key:'compass-data'});if(r?.value)return r.value}catch{}}
  try{return localStorage.getItem(LS)}catch{return null}
 },
 async save(txt){
  if(ELN){const ok=await ELN.save(txt);if(!ok)throw new Error('disk');return}
  let ok=false;
  if(NATIVE){try{await plug('Preferences').set({key:'compass-data',value:txt});ok=true}catch{}}
  try{localStorage.setItem(LS,txt);ok=true}catch{}
  if(!ok)throw new Error('storage');
 }
};
const Key={
 async get(){if(ELN)return(await ELN.getKey())||'';if(NATIVE){try{return(await plug('Preferences').get({key:'compass-key'})).value||''}catch{return''}}try{return localStorage.getItem('compass-key')||''}catch{return''}},
 async set(k){if(ELN)return ELN.setKey(k);if(NATIVE){const p=plug('Preferences');return k?p.set({key:'compass-key',value:k}):p.remove({key:'compass-key'})}try{k?localStorage.setItem('compass-key',k):localStorage.removeItem('compass-key')}catch{}}
};
let saveT=0,saveErr=false,dirty=false;
function snapshot(){const o={app:'compass',version:2,saved:new Date().toISOString(),settings:S.settings};for(const c of COLS)o[c]=S[c];return JSON.stringify(o)}
function queueSave(){dirty=true;clearTimeout(saveT);saveT=setTimeout(flush,250)}
async function flush(force){clearTimeout(saveT);if(mode!=='local'||(!dirty&&!force))return;dirty=false;try{await Store.save(snapshot());if(saveErr){saveErr=false;banner('')}stamp()}catch{dirty=true;saveErr=true;banner('Compass could not save to this device. Free up some space, then try again.')}}
function write(path,val){
 if(mode!=='cloud'){queueSave();return}
 if(inflight[path]){queued[path]={v:val};return}
 inflight[path]=true;
 let p;try{const r=db.doc(path);p=val===null?r.delete():r.set(val)}catch(e){p=Promise.reject(e)}
 Promise.resolve(p).then(()=>stamp(),e=>toast('Not saved: '+(e?.message||'try again'))).finally(()=>{delete inflight[path];const q=queued[path];if(q){delete queued[path];write(path,q.v)}});
}
const pathOf=(c,id)=>`${base}/lists/${c}/${id}`;
function put(c,id,obj){S[c]={...S[c],[id]:obj};write(pathOf(c,id),obj);afterChange(c);render()}
function del(c,id){const n={...S[c]};delete n[id];S[c]=n;write(pathOf(c,id),null);afterChange(c);render()}
function mut(c,id,fn){const o=clone(S[c][id]);fn(o);put(c,id,o);return o}
function putSettings(obj){S.settings=obj;write(base+'/settings',obj);afterChange('settings');render()}
function afterChange(c){if(c==='routine'||c==='settings'||c==='prefs')scheduleReminders()}
function stamp(){const el=$('#savedAt');if(el)el.textContent=mode==='cloud'?'Saved to your Claude account':mode==='local'?(NATIVE||ELN?'Saved on this device':'Saved in this browser'):'Opening…'}
function applyCol(c,snap){
 const next={};
 for(const d of snap.docs)next[d.id]=d.data();
 for(const id of new Set([...Object.keys(next),...Object.keys(S[c])])){const p=pathOf(c,id);if(inflight[p]||queued[p]){if(S[c][id])next[id]=S[c][id];else delete next[id]}}
 S[c]=next;loaded.add(c);render();
}
const NEED=COLS.length+1;
function adopt(j){if(!j||typeof j!=='object')return 0;let n=0;if(j.settings&&typeof j.settings==='object'){S.settings=j.settings;n++}for(const c of COLS){const src=j[c];if(!src||typeof src!=='object'||Array.isArray(src))continue;const out={};for(const[id,v]of Object.entries(src))if(/^[\w-]{1,60}$/.test(id)&&v&&typeof v==='object'&&!Array.isArray(v)){out[id]=v;n++}S[c]=out}return n}
async function boot(){
 if(IN_CLAUDE){
  const cl=window.claude;let user=null;
  cl.use('sample').then(s=>{sample=s;render()},()=>{});
  try{[db,user]=await Promise.all([cl.use('db'),cl.use('user')])}catch{db=null}
  let id=null;if(db&&user){try{id=await user.id()}catch{}}
  if(db&&id){
   base='data/users/'+id;mode='cloud';stamp();
   const t=setTimeout(()=>{if(loaded.size<NEED)toast('Still fetching your saved data…')},10000);
   const fail=e=>{clearTimeout(t);toast('Could not load your data: '+(e?.message||'check your connection'))};
   db.doc(base+'/settings').onSnapshot(s=>{if(!inflight[base+'/settings']&&!queued[base+'/settings']&&s.exists)S.settings=s.data();loaded.add('settings');if(loaded.size>=NEED)clearTimeout(t);render()},fail);
   for(const c of COLS)db.collection(base+'/lists/'+c).onSnapshot(s=>{applyCol(c,s);if(loaded.size>=NEED)clearTimeout(t)},fail);
   desktopInit();
   return;
  }
 }
 const txt=await Store.load();
 if(txt){try{adopt(JSON.parse(txt))}catch{try{localStorage.setItem('compass-unreadable-'+Date.now(),txt)}catch{}banner('Your saved data could not be read. A copy was kept aside, and a backup file can restore it in Settings.')}}
 mode='local';for(const k of['settings',...COLS])loaded.add(k);
 onbActive=needsOnb();
 try{hasKey=!!(await Key.get())}catch{}
 stamp();render();nativeInit();scheduleReminders();startTicker();
 if(ELN)ELN.shell({tray:!!S.settings?.tray,openAtLogin:!!S.settings?.openAtLogin}).catch(()=>{});
}

/* ---------- derived ---------- */
function latestWheel(){const k=Object.keys(S.wheel).sort();return k.length?S.wheel[k[k.length-1]]:null}
function scores(){return latestWheel()?.scores||{}}
const sched=(h,d)=>(h.days?.length?h.days:ALL).includes(d.getDay());
function streak(h){let d=new Date(),n=0;if(!h.done?.[ymd(d)])d=addDays(d,-1);for(let i=0;i<800;i++){const k=ymd(d);if(h.created&&k<h.created)break;if(h.done?.[k])n++;else if(sched(h,d))break;d=addDays(d,-1)}return n}
function rate30(h){let s=0,dn=0;for(let i=0;i<30;i++){const d=addDays(new Date(),-i),k=ymd(d);if(h.created&&k<h.created)break;if(sched(h,d)){s++;if(h.done?.[k])dn++}}return s?Math.round(dn/s*100):0}
function prog(g){if(g.done)return 100;const m=g.ms||[];return m.length?Math.round(m.filter(x=>x.done).length/m.length*100):0}
function dueTxt(g){if(!isDate(g.due))return'';const n=dayDiff(ymd(),g.due);if(g.done)return`Due ${fmt(g.due)}`;if(n<0)return`<span class="late">Overdue by ${plural(-n,'day')}</span>`;if(n===0)return'<span class="late">Due today</span>';return`Due ${fmt(g.due)} · ${plural(n,'day')} left`}
const sortGoals=a=>a.sort(([,x],[,y])=>(y.focus?1:0)-(x.focus?1:0)||(x.due||'9999').localeCompare(y.due||'9999')||(x.created||'').localeCompare(y.created||''));
function dayBounds(){const p=pref('day'),wm=toMin(p.wake||'06:00');let sm=toMin(p.sleep||'22:00');if(sm<=wm)sm+=1440;return{wake:p.wake||'06:00',sleep:p.sleep||'22:00',wm,sm}}
function blocksFor(dw){const{wm,sm}=dayBounds();return Object.entries(S.routine).filter(([,b])=>!b.days?.length||b.days.includes(dw)).map(([id,b])=>{let a=toMin(b.start),e=toMin(b.end||b.start);if(a<wm&&sm>1440&&a+1440<=sm)a+=1440;if(e<a%1440&&e+1440>a)e+=1440;else if(e<a)e+=1440;if(e<a)e=a;return{id,b,a,e}}).sort((x,y)=>x.a-y.a)}
function nowMin(){const n=new Date(),{wm,sm}=dayBounds();let m=n.getHours()*60+n.getMinutes();if(m<wm&&sm>1440&&m+1440<=sm)m+=1440;return m}
const SR=[1,3,7,14,30,60];
function nextRev(tp){if(!tp.learned||(tp.rev||0)>=SR.length)return null;return ymd(addDays(parseYmd(tp.last||tp.learned),SR[tp.rev||0]))}
function dueTopics(){const out=[];for(const[cid,c]of Object.entries(S.study))for(const l of c.levels||[])for(const m of l.modules||[])for(const tp of m.topics||[]){const n=nextRev(tp);if(n&&n<=ymd())out.push({cid,c,m,tp})}return out}

/* ---------- AI ---------- */
function md(t){let h='',ul=false;for(let l of esc(t).split('\n')){l=l.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');const m=l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);if(m){if(!ul){h+='<ul>';ul=true}h+=`<li>${m[1]}</li>`;continue}if(ul){h+='</ul>';ul=false}const hd=l.match(/^#{1,4}\s+(.*)/);if(hd)h+=`<h4>${hd[1]}</h4>`;else if(l.trim())h+=`<p>${l}</p>`}return h+(ul?'</ul>':'')}
const aiReady=()=>!!sample||hasKey;
function aiBody(key,saved){const s=AI[key];return s?.err?`<p class="errmsg">${esc(s.err)}</p>`:s?.text?md(s.text):s?.busy?'<div class="loading-bar"></div><p class="mute" style="margin-top:10px">Claude is thinking it through…</p>':saved?md(saved):''}
function aiBox(key,saved,label,ph){
 if(IN_CLAUDE&&!sample&&!saved)return'';
 if(!aiReady())return `<section class="card"><div class="ct"><h2>Ask Claude</h2></div><p class="note">Get tailored advice from Claude using everything above. Add your own Anthropic API key in <a href="#setup" style="color:var(--yel)">Settings</a> to switch this on. The built-in guidance works without it.</p>${saved?`<div class="aiout" style="margin-top:12px">${md(saved)}</div>`:''}</section>`;
 return `<section class="card"><div class="ct"><h2>Ask Claude</h2>${saved&&!AI[key]?'<span class="lnk">Last advice, saved</span>':''}</div><label class="f" for="aiq-${key}">Anything specific? Optional<textarea id="aiq-${key}" style="min-height:64px" placeholder="${esc(ph)}"></textarea></label><div style="margin:12px 0"><button class="btn pri" id="aib-${key}" data-act="ai" data-k="${key}"${AI[key]?.busy?' disabled':''}>${ic('spark')}${label}</button></div><div class="aiout" id="ai-${key}" aria-live="polite">${aiBody(key,saved)}</div></section>`;
}
function paintAI(key){const el=document.getElementById('ai-'+key);if(el)el.innerHTML=aiBody(key,'');const b=document.getElementById('aib-'+key);if(b)b.disabled=!!AI[key]?.busy}
function apiErr(status,msg){return{code:status===401||status===403?'bad_key':status===429?'rate_limited':status===529||status===503?'overloaded':status===0?'offline':'http',message:msg||('HTTP '+status)}}
// Current Claude models think before they answer, and that thinking counts toward max_tokens,
// so the budget has to leave room for both. Effort keeps advice quick and affordable.
async function llm(prompt,maxTokens=8000,onText,effort='medium'){
 if(sample){const r=await sample(prompt,{cache:false,onText});return r.text}
 const model=S.settings?.model||MODELS[0][0];
 const body={model,max_tokens:maxTokens,output_config:{effort},messages:[{role:'user',content:prompt}]};
 // If a safety check declines the request, let the API retry it on a suitable model instead of failing.
 if(!/haiku/.test(model))body.fallbacks='default';
 if(ELN){const r=await ELN.ask(body);if(!r.ok)throw apiErr(r.status,r.error);return answer(r.json)}
 const key=await Key.get();if(!key)throw apiErr(401,'No API key saved');
 const headers={'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'};
 if(body.fallbacks)headers['anthropic-beta']=FALLBACK_BETA;
 let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers,body:JSON.stringify(body)})}catch(e){throw apiErr(0,e?.message)}
 let j={};try{j=await r.json()}catch{}
 if(!r.ok)throw apiErr(r.status,j?.error?.message);
 return answer(j);
}
const FALLBACK_BETA='server-side-fallback-2026-07-01';
// Turn a Messages API response into the text to show, with a clear message when there is none.
function answer(j){
 const text=(j?.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('\n').trim();
 if(j?.stop_reason==='refusal')throw{code:'refusal',message:j?.stop_details?.explanation||''};
 if(j?.stop_reason==='max_tokens'){if(!text)throw{code:'cut'};return text+'\n\n(This answer was cut short. Ask again with a narrower question for the rest.)'}
 return text;
}
const AIERR={bad_key:'Your API key was refused. Check it in Settings.',rate_limited:'Too many requests right now. Give it a minute and try again.',overloaded:'Claude is very busy right now. Try again in a minute.',offline:'You seem to be offline. Ask Claude needs internet; everything else in Compass works offline.',not_granted:'Claude help was not allowed. The built-in guidance still works.',refusal:'Claude declined to answer this one. Try rewording the question.',cut:'Claude ran out of room before answering. Try a shorter, more specific question.'};
async function askAI(key,prompt,save){
 if(!aiReady()){toast('Add your API key in Settings first');return}
 if(AI[key]?.busy)return;
 AI[key]={busy:true,text:''};paintAI(key);
 try{const text=await llm(prompt,8000,({text})=>{AI[key].text=text;paintAI(key)});if(!text)throw{code:'http',message:'Claude returned an empty answer.'};AI[key]={busy:false,text};paintAI(key);save(text);buzz('ok')}
 catch(e){AI[key]={busy:false,text:'',err:AIERR[e?.code]||('Could not get advice. '+(e?.message||''))};if(e?.code==='not_granted')sample=null;paintAI(key)}
}

/* ---------- generic list ---------- */
function listUI(col_,id,path,items,{check=false,ph='Add an item'}={}){
 const k=`${col_}|${id}|${path}`;
 return `<ul class="li">${(items||[]).map(it=>`<li>${check?`<button class="tick sm" data-act="liTog" data-k="${esc(k)}" data-i="${esc(it.id)}" aria-pressed="${!!it.done}" aria-label="Done: ${esc(it.t)}">${ck}</button>`:''}<span class="${it.done?'dn':''}">${esc(it.t)}</span>${xbtn('liDel',`data-k="${esc(k)}" data-i="${esc(it.id)}"`,'Remove '+it.t)}</li>`).join('')}</ul><form class="add" data-add="li" data-k="${esc(k)}"><input type="text" name="t" id="add-${kid(k)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" maxlength="300"><button class="btn br sm" type="submit">Add</button></form>`;
}

/* ---------- Onboarding ---------- */
function vOnboard(){
 const dots=`<div class="dots" aria-hidden="true">${[0,1,2].map(i=>`<i class="${i<=onbStep?'on':''}"></i>`).join('')}</div>`;
 const p=pref('day');
 const steps=[
  `<div class="eyebrow">Welcome</div><h1>Compass</h1><p class="mute">One place for your whole life: your day from wake to sleep, your goals and habits, your studies, training, business, money, love and travel. ${IN_CLAUDE?'Your data is saved privately to your Claude account.':'Everything stays private on this device.'}</p><label class="f">What should Compass call you?<input type="text" id="ob-name" value="${esc(S.settings?.name||'')}" placeholder="Your first name" autocomplete="given-name" maxlength="40"></label><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="onbNext">Continue</button><button class="btn ghost" data-act="onbSkip">Skip setup</button></div>`,
  `<div class="eyebrow">Your day</div><h1 style="font-size:clamp(36px,7vw,50px)">When does your day start and end?</h1><p class="mute">Compass maps everything you do between waking up and going to sleep.</p><div class="two"><label class="f">I wake up at<input type="time" id="ob-wake" value="${esc(p.wake||'06:00')}"></label><label class="f">I go to sleep at<input type="time" id="ob-sleep" value="${esc(p.sleep||'22:00')}"></label></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="onbNext">Continue</button><button class="btn ghost" data-act="onbBack">Back</button></div>`,
  `<div class="eyebrow">First step</div><h1 style="font-size:clamp(36px,7vw,50px)">Where do you want to begin${S.settings?.name?', '+esc(S.settings.name):''}?</h1><p class="mute">You can do all of these later. Pick one to start.</p><div class="stack" style="gap:8px">${[['wheel','Rate my life wheel','See where life feels full and where it needs care','wheel'],['day','Map my day','Plan every block from wake to sleep','day'],['goals','Set my first goal','Big or small, no ceiling','goals'],['study','Add my studies','A degree or course, year by year','study']].map(([v,t,d,i])=>`<button class="pick" data-act="onbDone" data-v="${v}"><div class="ico">${ic(i)}</div><div style="flex:1">${t}<small>${d}</small></div></button>`).join('')}</div><button class="btn ghost" data-act="onbDone" data-v="today">Just take me to Today</button>`];
 return `<div class="onb"><div class="card"><div class="art">${climbArt([0.06,0.3,0.6][onbStep],['Base camp','Setting out','On the trail'][onbStep])}</div><div class="body">${dots}${steps[onbStep]}</div></div></div>`;
}

/* ---------- Today ---------- */
function vToday(){
 const t=ymd(),now=new Date(),hr=now.getHours();
 const greet=hr<5?'Still up':hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
 const name=S.settings?.name?.trim();
 const A=areas(),sc=scores(),rated=A.filter(a=>sc[a.id]>0);
 const avg=rated.length?rated.reduce((s,a)=>s+sc[a.id],0)/rated.length:0;
 const low=[...rated].sort((a,b)=>sc[a.id]-sc[b.id])[0];
 const habs=Object.entries(S.habits).filter(([,h])=>sched(h,now));
 const doneN=habs.filter(([,h])=>h.done?.[t]).length,hp=habs.length?Math.round(doneN/habs.length*100):0;
 const goals=Object.values(S.goals),active=Object.entries(S.goals).filter(([,g])=>!g.done);
 const gp=active.length?Math.round(active.reduce((s,[,g])=>s+prog(g),0)/active.length):0;
 const best=Math.max(0,...Object.values(S.habits).map(streak));
 const ci=S.checkins[t]||{};
 let tip;
 if(!rated.length)tip=`<p class="tip">Rate your eight life areas to draw your wheel and find where to focus. <a href="#wheel">Rate now</a></p>`;
 else{const lg=active.filter(([,g])=>g.area===low.id).length;tip=`<p class="tip">Lowest area right now: <b>${esc(low.name)}, ${sc[low.id]} out of 10</b>. ${lg?`You have ${plural(lg,'goal')} there. Keep going.`:`No goal there yet. <a href="#" data-act="editGoal" data-area="${esc(low.id)}">Add one</a>`}</p>`}
 let focus=active.filter(([,g])=>g.focus);const pinned=focus.length>0;
 if(!pinned)focus=sortGoals([...active]);
 focus=focus.slice(0,4);
 const wkKey=ymd(addDays(now,-6));
 const wkHab=Object.values(S.habits).reduce((s,h)=>s+Object.keys(h.done||{}).filter(k=>k>=wkKey).length,0);
 const wkGym=Object.values(S.gymLogs).filter(l=>l.date>=wkKey).length;
 const wkJ=Object.values(S.journal).filter(e=>e.date>=wkKey).length+Object.entries(S.checkins).filter(([k,c])=>k>=wkKey&&c.note?.trim()).length;
 const bl=blocksFor(now.getDay()),nm=nowMin(),curB=bl.find(x=>nm>=x.a&&nm<x.e),nxB=bl.find(x=>x.a>nm);
 const climbLabel=active.length?`${gp}% up`:'Base camp';
 const scale=(k,labels)=>labels.map((l,i)=>`<button data-act="ci" data-k="${k}" data-v="${i+1}" aria-pressed="${ci[k]===i+1}" aria-label="${k==='mood'?'Mood':'Energy'} ${i+1}, ${l}"><b>${i+1}</b>${l}</button>`).join('');
 return `<section class="band"><div class="wrap">
 <section class="card hero" data-climb="${active.length?gp/100:0.03}">
  <div class="art">${climbArt(active.length?gp/100:0.03,climbLabel)}</div>
  <div class="txt">
   <div class="date">${now.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</div>
   <h1>${greet}${name?`,<br><em>${esc(name)}</em>`:'.'}</h1>
   <div class="bal"><b>${rated.length?avg.toFixed(1):'–'}</b><span>out of 10<br>life balance</span></div>
   ${tip}
   <div class="pills"><button class="btn pri" data-act="editGoal">New goal</button><button class="btn br" data-act="editHabit">New habit</button></div>
  </div>
 </section>
 <div class="top">
  <section class="card k-whl"><div class="ct"><h2>Life wheel</h2><a href="#wheel">Re-rate</a></div><div class="wheelbox"><svg class="lw" role="img" aria-label="Life wheel with your ratings for each area"></svg></div></section>
  <section class="card k-gau"><div class="ct"><h2>Today's habits</h2></div>
   <div class="gwrap"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="tr" cx="60" cy="60" r="48" pathLength="100" stroke-dasharray="75 100" transform="rotate(135 60 60)"/><circle class="fl rf" cx="60" cy="60" r="48" pathLength="100" stroke-dasharray="${0.75*hp} 100" transform="rotate(135 60 60)" ${hp?'':'stroke-opacity="0"'}/></svg><div class="in"><b>${doneN}/${habs.length}</b><span>done today</span></div></div>
   <div class="mini"><div><b>${best}</b><span>Best streak</span></div><div style="text-align:right"><b>${hp}%</b><span>Of today</span></div></div>
  </section>
  <section class="card k-rng"><div class="ct"><h2>Goals</h2><a href="#goals">All</a></div>
   <div class="gwrap" style="max-width:170px"><svg viewBox="0 0 120 120" style="transform:rotate(-90deg)" aria-hidden="true"><circle class="tr" cx="60" cy="60" r="48"/><circle class="fy rf" cx="60" cy="60" r="48" pathLength="100" stroke-dasharray="${gp} 100" ${gp?'':'stroke-opacity="0"'}/></svg><div class="in"><b>${gp}%</b><span>average</span></div></div>
   <div class="mini"><div><b>${active.length}</b><span>Active</span></div><div style="text-align:right"><b>${goals.filter(g=>g.done).length}</b><span>Achieved</span></div></div>
  </section>
  <section class="card k-bar"><div class="ct"><h2>Area scores</h2><a href="#wheel">${rated.length} of ${A.length} rated</a></div>
   <div class="bars">${A.map(a=>{const v=+sc[a.id]||0;return `<div style="--c:${col(a.color)}"><em>${v||'–'}</em><u><i style="height:${v*10}%"></i></u><span title="${esc(a.name)}">${esc(a.name.slice(0,3))}</span></div>`}).join('')}</div>
  </section>
 </div>
 <div class="bot">
  <section class="card"><div class="ct"><h2>Check in</h2></div>
   <div class="mute sm-t">Mood</div><div class="scale" role="group" aria-label="Mood">${scale('mood',MOOD)}</div>
   <div class="mute sm-t">Energy</div><div class="scale" role="group" aria-label="Energy" style="margin-bottom:0">${scale('energy',ENERGY)}</div>
  </section>
  <section class="card"><div class="ct"><h2>Habits due today</h2><a href="#habits">All habits</a></div>
   ${habs.length?habs.map(([id,h])=>{const a=areaOf(h.area),s=streak(h);return `<div class="row" style="--c:${col(a.color)}"><div class="grow">${esc(h.title)}<small><span class="dot"></span> ${esc(a.name)}${s?` · ${s}-day streak`:''}</small></div><button class="tick" data-act="hab" data-id="${esc(id)}" data-d="${t}" aria-pressed="${!!h.done?.[t]}" aria-label="Done: ${esc(h.title)}">${ck}</button></div>`}).join(''):empty('habits','Nothing due today. Small daily actions are how big goals get done.','<button class="btn pri sm" data-act="editHabit">Add a habit</button>')}
  </section>
  <section class="card"><div class="ct"><h2>${pinned?'Focus goals':'Next up'}</h2><a href="#goals">All goals</a></div>
   ${focus.length?focus.map(([id,g])=>{const a=areaOf(g.area),p=prog(g),nx=(g.ms||[]).find(m=>!m.done);return `<div class="row"><div class="ico" style="background:#4a3624;background:color-mix(in srgb,${col(a.color)} 28%,#3a2a1c)">${ic('goals')}</div><div class="grow">${esc(g.title)}<small>${nx?'Next: '+esc(nx.t):esc(a.name)}${g.due?' · '+dueTxt(g):''}</small></div><span class="amt">${p}%</span></div>`}).join('')+(pinned?'':'<p class="mute sm-t" style="margin-top:8px">Star a goal to pin it here.</p>'):empty('goals','No goals yet. Pick one area of your wheel and decide what better looks like.','<button class="btn pri sm" data-act="editGoal">Set a goal</button>')}
  </section>
 </div>
 <div class="ref">
  <section class="card"><div class="ct"><h2>Reflection</h2><a href="#journal">Journal</a></div>
   <label for="refl" style="font:400 30px/1.15 var(--serif);display:block">${esc(PROMPTS[Math.floor(parseYmd(t)/864e5)%PROMPTS.length])}</label>
   <textarea id="refl" data-ci="${t}" placeholder="A few honest lines are enough" style="margin-top:14px" maxlength="5000">${esc(ci.note||'')}</textarea>
   <p class="faint sm-t" style="margin-top:6px">Saves as you type.</p>
  </section>
  <section class="card nowc"><div class="ct"><h2>Right now</h2><a href="#day">Day map</a></div>
   ${bl.length?`${curB?`<div class="lbl">Now, until ${esc(curB.b.end||'')}</div><h3>${esc(curB.b.title)}</h3>`:`<div class="lbl">Open time</div><h3>${nm<dayBounds().wm?'Before your day starts':nm>=dayBounds().sm?'Time to wind down':'Nothing planned'}</h3>`}${nxB?`<p class="mute" style="margin-top:12px">Next at <b style="color:var(--yel)">${esc(nxB.b.start)}</b>: ${esc(nxB.b.title)}</p>`:'<p class="mute" style="margin-top:12px">Nothing else planned today.</p>'}`:`<p class="mute" style="margin-bottom:14px">Map your day from wake to sleep so you always know what's now and what's next.</p><a class="btn pri sm" href="#day">Map my day</a>`}
  </section>
  <section class="card"><div class="ct"><h2>Last 7 days</h2></div>
   <div class="wk"><div><span>Habit check-offs</span><b>${wkHab}</b></div><div><span>Workouts</span><b>${wkGym}</b></div><div><span>Journal entries</span><b>${wkJ}</b></div></div>
  </section>
 </div>
 </div></section>`;
}

/* ---------- Day map ---------- */
const LINKS=[['','No link'],['study','Knowledge bank'],['gym','Gym'],['business','Business'],['savings','Savings'],['partner','Partner'],['travel','Travel'],['goals','Goals'],['habits','Habits'],['journal','Journal'],['wheel','Life wheel']];
function vDay(){
 const now=new Date(),t=ymd(),dw=dayPick??now.getDay(),isToday=dw===now.getDay();
 const{wake,sleep,wm,sm}=dayBounds(),bl=blocksFor(dw),log=S.daylog[t]||{},nm=nowMin();
 const planned=bl.reduce((s,x)=>s+(x.e-x.a),0),doneN=bl.filter(x=>log.done?.[x.id]).length;
 let c=wm,rows=`<div class="edge">${ic('sun')}<b>${esc(wake)}</b>Wake up</div>`;
 const gap=(a,b)=>b-a>=20?`<div class="gapr"><span>Open time · ${dur(b-a)}</span><button class="btn ghost sm" data-act="editBlock" data-s="${hm(a)}" data-e="${hm(b)}">Fill</button></div>`:'';
 for(const x of bl){rows+=gap(c,x.a);const a=areaOf(x.b.area),lk=LINKS.find(l=>l[0]===x.b.link),on=!!log.done?.[x.id],isNow=isToday&&nm>=x.a&&nm<x.e;
  rows+=`<div class="blk${isNow?' now':''}${isToday&&on?' done':''}" style="--c:${col(a.color)}"><div class="tm">${esc(x.b.start)}<small>${esc(x.b.end||'')}</small></div><div><div class="tt">${isNow?'<span class="tag g" style="margin-right:6px">Now</span>':''}${esc(x.b.title)}</div><small><span class="dot"></span> ${esc(a.name)} · ${dur(x.e-x.a)}${x.b.link&&lk&&lk[0]?` · <a href="#${x.b.link}">Open ${esc(lk[1])}</a>`:''}</small></div><div style="display:flex;gap:4px;align-items:center">${isToday?`<button class="tick sm" data-act="blk" data-id="${esc(x.id)}" aria-pressed="${on}" aria-label="Done: ${esc(x.b.title)}">${ck}</button>`:''}<button class="x" data-act="editBlock" data-id="${esc(x.id)}" aria-label="Edit ${esc(x.b.title)}">${ic('edit')}</button></div></div>`;
  c=Math.max(c,x.e)}
 rows+=gap(c,sm)+`<div class="edge">${ic('moon')}<b>${esc(sleep)}</b>Sleep</div>`;
 const habs=Object.entries(S.habits).filter(([,h])=>sched(h,now)),dueN=dueTopics().length;
 const curB=isToday&&bl.find(x=>nm>=x.a&&nm<x.e);
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Day map</h1><p>Everything from the moment you wake up to the moment you sleep. Plan each weekday once, then tick blocks off as you live them.</p></div><button class="btn pri" data-act="editBlock">Add block</button></div>
  <div class="chips" role="group" aria-label="Weekday">${[1,2,3,4,5,6,0].map(d=>`<button data-act="dayPick" data-d="${d}" aria-pressed="${d===dw}">${DAYN[d]}${d===now.getDay()?' · today':''}</button>`).join('')}</div>
  <section class="card" style="margin-bottom:16px;padding-bottom:12px"><div style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:18px;align-items:center" class="dayhero">
   <div>${sunArc(wm,sm,isToday?nm:wm-1,bl,log,isToday)}</div>
   <div><div class="eyebrow">${isToday?(curB?'Right now':'Today'):DAYN[dw]}</div><div style="font:400 clamp(30px,3.5vw,42px)/1.05 var(--serif)">${isToday?(curB?esc(curB.b.title):(nm<wm?'Your day has not started yet':nm>=sm?'Rest well. Tomorrow is mapped.':'Open time')):plural(bl.length,'block')+' planned'}</div>
    <div class="figs3" style="margin-top:14px"><div><b>${dur(sm-wm)}</b><span>Awake</span></div><div><b>${dur(planned)}</b><span>Planned</span></div><div><b>${isToday?doneN+'/'+bl.length:bl.length}</b><span>${isToday?'Done':'Blocks'}</span></div></div></div>
  </div></section>
  <div class="split">
   <div class="stack">
    <section class="card"><div class="ct"><h2>Wake and sleep</h2></div>
     <div class="two"><label class="f">Wake up<input type="time" id="d-wake" data-b="prefs|day|wake" value="${esc(wake)}"></label><label class="f">Sleep<input type="time" id="d-sleep" data-b="prefs|day|sleep" value="${esc(sleep)}"></label></div>
    </section>
    ${isToday?`<section class="card"><div class="ct"><h2>Anytime today</h2></div>
     ${habs.map(([id,h])=>{const a=areaOf(h.area);return `<div class="row" style="--c:${col(a.color)}"><div class="grow">${esc(h.title)}<small>Habit · ${esc(a.name)}</small></div><button class="tick sm" data-act="hab" data-id="${esc(id)}" data-d="${t}" aria-pressed="${!!h.done?.[t]}" aria-label="Done: ${esc(h.title)}">${ck}</button></div>`}).join('')}
     ${dueN?`<div class="row"><div class="grow">${plural(dueN,'study review')} due<small>Spaced repetition</small></div><a class="btn sm" href="#study">Review</a></div>`:''}
     ${!habs.length&&!dueN?'<p class="mute">No habits or reviews due today.</p>':''}</section>`:''}
   </div>
   <section class="card tl">${bl.length?rows:empty('day',`Nothing mapped for ${DAYN[dw]} yet. Add blocks for everything you do, or start from a sample day and make it yours.`,`<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri sm" data-act="editBlock">Add block</button><button class="btn br sm" data-act="sampleDay">Load a sample day</button></div>`)}</section>
  </div>
 </div></section>`;
}
const SAMPLE_DAY=[['05:30','06:00','Wake, water, plan the day','mind','journal'],['06:00','07:00','Workout','health','gym'],['07:00','07:45','Shower and breakfast','health',''],['08:00','12:00','Deep work','career','business'],['12:30','13:15','Lunch and a walk','health',''],['13:15','17:00','Work or classes','career',''],['17:30','19:00','Study session','learn','study'],['19:00','20:00','Dinner with family or partner','people','partner'],['20:00','20:20','Money check','money','savings'],['20:20','21:30','Free time or a hobby','fun',''],['21:30','22:00','Journal and plan tomorrow','purpose','journal']];
function blockDlg(id,s,e){
 const b=id?S.routine[id]:null,days=b?.days?.length?b.days:ALL;
 openDlg(`<h2 id="dlgTitle">${b?'Edit block':'New block'}</h2>
  <label class="f">What are you doing?<input type="text" id="b-title" name="title" value="${esc(b?.title||'')}" placeholder="Morning run" required maxlength="120"></label>
  <div class="two"><label class="f">Start<input type="time" id="b-start" name="start" value="${esc(b?.start||s||'07:00')}"></label><label class="f">End<input type="time" id="b-end" name="end" value="${esc(b?.end||e||'08:00')}"></label></div>
  <div class="two"><label class="f">Life area<select id="b-area" name="area">${areaOpts(b?.area??areas()[0]?.id)}</select></label><label class="f">Link to a mode<select id="b-link" name="link">${opts(LINKS,b?.link||'')}</select></label></div>
  <fieldset style="border:0;padding:0;margin:0"><legend class="f" style="margin-bottom:8px;font-weight:600;font-size:14px;color:var(--mute)">Which days?</legend><div class="days">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" id="b-d${d}" name="d" value="${d}"${days.includes(d)?' checked':''}><span>${DAYN[d].slice(0,2)}</span></label>`).join('')}</div></fieldset>
  <div class="acts">${b?'<button type="button" class="btn ghost danger" data-act="delDoc" data-c="routine" data-confirm="Tap again to delete">Delete</button>':''}<button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Save block</button></div>`,fd=>{
  const title=String(fd.get('title')||'').trim();if(!title){toast('Name this block');return false}
  const ds=fd.getAll('d').map(Number);if(!ds.length){toast('Pick at least one day');return false}
  const st=String(fd.get('start')||'07:00'),en=String(fd.get('end')||'');
  if(en&&en===st){toast('The end time needs to be after the start');return false}
  put('routine',id||nid(),{title,start:st,end:en,area:String(fd.get('area')||''),link:String(fd.get('link')||''),days:ds.length===7?[]:ds.sort()});
 },id);
}

/* ---------- Knowledge bank ---------- */
const QUIZ=[
 {k:'way',q:'When you learn something new, what helps most?',o:[['visual','Seeing it: diagrams, videos, colour'],['read','Reading and writing my own notes'],['aural','Hearing it explained or talking it through'],['hands','Doing it: problems, practice, examples']]},
 {k:'focus',q:'How long can you focus before your mind drifts?',o:[['20','About 15 to 20 minutes'],['25','About 25 to 30 minutes'],['45','About 45 to 50 minutes'],['90','An hour or more']]},
 {k:'time',q:'When is your brain sharpest?',o:[['early','Early morning'],['late','Late morning'],['afternoon','Afternoon'],['night','Evening or night']]},
 {k:'revise',q:'How do you usually revise?',o:[['reread','Re-reading notes or slides'],['highlight','Highlighting and summarising'],['test','Testing myself or doing past papers'],['teach','Explaining it to someone else']]},
 {k:'block',q:'What gets in your way most?',o:[['start','Getting started, procrastination'],['forget','Forgetting what I studied'],['hard','Understanding hard concepts'],['exam','Pressure in exams'],['volume','Too much content, not enough time']]}];
const METHODS={
 recall:['Active recall','Close your notes and write or say everything you remember, then check the gaps. Pulling information out of memory builds it far better than reading it again.'],
 spaced:['Spaced repetition','Review each topic 1, 3, 7, 14, 30 and 60 days after you learn it. Mark topics as learned and Compass tells you when each review is due.'],
 feynman:['Feynman technique','Explain the idea in plain words as if teaching a 12-year-old. Wherever you stumble is exactly what to study next.'],
 interleave:['Interleaving','Mix different topics or problem types in one session instead of doing one type in a block. It feels harder and sticks better.'],
 visual:['Mind maps and sketch notes','Turn each module into one page of boxes, arrows and colour. Then redraw it from memory to test yourself.'],
 cornell:['Cornell notes','Notes on the right, questions on the left, a three-line summary at the bottom. Cover the right side and answer the questions.'],
 aural:['Talk it out','Explain topics aloud, record short voice notes to replay, or join a study group where everyone teaches one section.'],
 practice:['Practice problems and past papers','Learn by doing: work through examples first, then past papers. Redo every mistake a few days later.'],
 starter:['Two-minute start','Decide exactly when and where you will study, then commit to just two minutes. Starting is the hard part; momentum follows.'],
 examples:['Elaborate with examples','For every hard concept ask how and why it works, and find two real examples. Link it to something you already know.'],
 exam:['Exam simulation','Do full past papers under timed, silent conditions. Knowing the format well takes pressure off on the day.'],
 chunk:['Prioritise and chunk','Rank topics by exam weight and by how weak you are. Break big ones into short chunks and do the highest-value work first.']};
const TIMES={early:['early morning','06:00'],late:['late morning','09:30'],afternoon:['afternoon','14:00'],night:['evening','19:30']};
const WAYL={visual:'Visual',read:'Reading and writing',aural:'Listening and talking',hands:'Hands-on'};
function studyPlan(a){
 const m=['recall','spaced',{visual:'visual',read:'cornell',aural:'aural',hands:'practice'}[a.way]];
 if(a.revise==='teach')m.push('feynman');if(a.revise==='test')m.push('interleave');
 m.push({start:'starter',forget:'interleave',hard:'feynman',exam:'exam',volume:'chunk'}[a.block]);if(a.block==='hard')m.push('examples');
 return{m:[...new Set(m.filter(Boolean))].slice(0,6),ses:{20:[20,5],25:[25,5],45:[45,10],90:[75,15]}[a.focus]||[25,5],tm:TIMES[a.time]||TIMES.night,passive:a.revise==='reread'||a.revise==='highlight'};
}
const ST=[['todo','To do'],['doing','Studying'],['done','Done']];
const KINDS=[['degree','Degree'],['diploma','Diploma'],['cert','Certificate'],['course','Short course'],['self','Self-study']];
function courseStats(c){let mods=0,done=0,tps=0,lr=0;for(const l of c.levels||[])for(const m of l.modules||[]){mods++;if(m.status==='done')done++;for(const tp of m.topics||[]){tps++;if(tp.learned)lr++}}return{mods,done,tps,lr,p:mods?Math.round(done/mods*100):0}}
function mpath(c,mid){for(let i=0;i<(c.levels||[]).length;i++){const j=(c.levels[i].modules||[]).findIndex(m=>m.id===mid);if(j>=0)return`levels.${i}.modules.${j}`}return''}
function findMod(c,mid){for(const l of c.levels||[])for(const m of l.modules||[])if(m.id===mid)return m;return null}
function findTopic(c,tid){for(const l of c.levels||[])for(const m of l.modules||[])for(const tp of m.topics||[])if(tp.id===tid)return tp;return null}
function vStudy(){
 const C=Object.entries(S.study).sort(([,a],[,b])=>(a.created||'').localeCompare(b.created||''));
 if(!selCourse||!S.study[selCourse])selCourse=C[0]?.[0]||null;
 const ans=pref('study').ans,plan=ans?studyPlan(ans):null,due=dueTopics();
 const c=selCourse?S.study[selCourse]:null,cs=c?courseStats(c):null;
 const profile=plan?`<section class="card"><div class="ct"><h2>How you learn best</h2><button class="btn ghost sm" data-act="quiz">Retake quiz</button></div>
   <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px"><span class="tag y">${WAYL[ans.way]||'Your'} learner</span><span class="tag">${plan.ses[0]}-minute sessions</span><span class="tag">Sharpest in the ${plan.tm[0]}</span></div>
   <p style="margin-bottom:8px">Study in <b style="color:var(--yel)">${plan.ses[0]}-minute</b> rounds with ${plan.ses[1]}-minute breaks, two to four rounds per sitting. Put your hardest module in the ${plan.tm[0]}.</p>
   ${plan.passive?'<p class="note" style="margin-bottom:6px">Re-reading and highlighting feel productive but are among the weakest ways to remember. Swap them for the first method below.</p>':''}
   <div>${plan.m.map(k=>`<div class="meth"><b>${METHODS[k][0]}</b><p>${METHODS[k][1]}</p></div>`).join('')}</div>
   <button class="btn br" style="margin-top:14px" data-act="studyBlock">Add a study block to my day</button></section>`
  :`<section class="card"><div class="ct"><h2>Find your best way to study</h2></div><p class="note" style="margin-bottom:14px">Five quick questions about how you take things in, how long you focus and what trips you up. You get the study methods that fit you, backed by learning research.</p><button class="btn pri" data-act="quiz">Take the one-minute quiz</button></section>`;
 const revs=`<section class="card"><div class="ct"><h2>Reviews due</h2><span class="lnk">${due.length}</span></div>${due.length?due.slice(0,12).map(d=>`<div class="row"><div class="grow">${esc(d.tp.t)}<small>${esc(d.m.name)} · review ${(d.tp.rev||0)+1} of ${SR.length}</small></div><button class="btn pri sm" data-act="rev" data-c="${esc(d.cid)}" data-t="${esc(d.tp.id)}">Reviewed</button></div>`).join(''):'<p class="note">Nothing due. When you mark a topic as learned, it comes back for review 1, 3, 7, 14, 30 and 60 days later, so you remember it for good.</p>'}</section>`;
 const detail=c?`<section class="card"><div class="detail-head">${ring(cs.p,'var(--yel)',76)}<div style="flex:1 1 200px"><div class="meta">${esc(KINDS.find(k=>k[0]===c.kind)?.[1]||'Course')}${c.inst?' · '+esc(c.inst):''}${c.start?' · started '+fmt(c.start):''}</div><h2>${esc(c.title)}</h2><div class="meta" style="margin-top:6px">${cs.done} of ${plural(cs.mods,'module')} done · ${cs.lr} of ${plural(cs.tps,'topic')} learned</div></div><button class="btn lt sm" data-act="editCourse" data-id="${esc(selCourse)}">Edit</button></div></section>
  ${(c.levels||[]).map((l,li)=>`<section class="card lvl"><h2><input type="text" id="lv-${li}" data-b="study|${esc(selCourse)}|levels.${li}.name" value="${esc(l.name)}" aria-label="Name of this level" maxlength="60"></h2>
   ${(l.modules||[]).map(m=>{const open=openMods.has(m.id),tl=(m.topics||[]).filter(x=>x.learned).length,mp=mpath(c,m.id);return `<div class="mod"><div class="mh"><span class="nm">${esc(m.name)}${m.code?` <span class="faint sm-t">${esc(m.code)}</span>`:''}<br><small class="mute" style="font-weight:500">${tl} of ${plural((m.topics||[]).length,'topic')} learned</small></span>
    <select aria-label="Status of ${esc(m.name)}" id="ms-${esc(m.id)}" data-b="study|${esc(selCourse)}|${mp}.status">${opts(ST,m.status||'todo')}</select>
    <input type="text" class="gr" id="mg-${esc(m.id)}" data-b="study|${esc(selCourse)}|${mp}.grade" value="${esc(m.grade||'')}" placeholder="Grade" aria-label="Grade for ${esc(m.name)}" maxlength="12">
    <button class="btn ghost sm" data-act="modOpen" data-m="${esc(m.id)}" aria-expanded="${open}">${open?'Hide topics':'Topics'}</button>
    ${xbtn('modDel',`data-m="${esc(m.id)}" data-confirm="Tap again to remove"`,'Remove module '+m.name)}</div>
    ${open?`<div class="tps">${(m.topics||[]).map(tp=>{const n=nextRev(tp);return `<div class="row" style="padding:7px 0"><div class="grow">${esc(tp.t)}<small>${tp.learned?(n?`Learned ${fmt(tp.learned)} · next review ${n<=ymd()?'<b style="color:var(--yel)">due now</b>':fmt(n)}`:'Mastered'):'Not learned yet'}</small></div>${tp.learned?'':`<button class="btn br sm" data-act="learn" data-m="${esc(m.id)}" data-t="${esc(tp.id)}">Learned</button>`}${xbtn('tpDel',`data-m="${esc(m.id)}" data-t="${esc(tp.id)}"`,'Remove topic '+tp.t)}</div>`}).join('')}
     <form class="add" data-add="topic" data-m="${esc(m.id)}" style="margin-top:8px"><input type="text" name="t" id="at-${esc(m.id)}" placeholder="Add a topic or chapter" aria-label="Add a topic" maxlength="160"><button class="btn br sm" type="submit">Add</button></form></div>`:''}</div>`}).join('')}
   <form class="add" data-add="module" data-l="${li}" style="margin-top:12px"><input type="text" name="t" id="am-${li}" placeholder="Module name" aria-label="Module name" maxlength="120"><input type="text" name="code" id="amc-${li}" placeholder="Code, optional" aria-label="Module code" style="flex:0 1 140px" maxlength="20"><button class="btn br sm" type="submit">Add module</button></form>
   ${(l.modules||[]).length?'':`<div style="margin-top:8px">${xbtn('lvlDel',`data-l="${li}" data-confirm="Tap again to remove"`,'Remove '+l.name)}</div>`}
  </section>`).join('')}
  <div><button class="btn br" data-act="addLevel">Add another ${esc(c.word||'year')}</button></div>
  ${aiBox('c'+selCourse,c.ai,'Ask Claude for a study plan','For example: I have exams in six weeks and statistics is my weak spot')}`
  :`<section class="card">${empty('study','Add the degree or course you are studying. Break it into years, levels or semesters, then add each module and its topics.','<button class="btn pri sm" data-act="editCourse">Add a course</button>')}</section>`;
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Knowledge bank</h1><p>Your degrees and courses, year by year and module by module, with study methods matched to how you learn.</p></div><button class="btn pri" data-act="editCourse">Add course</button></div>
  <div class="split"><div class="stack">
   ${C.length?`<section class="card"><div class="ct"><h2>Courses</h2></div>${C.map(([id,x])=>{const s=courseStats(x);return `<button class="pick" data-act="selCourse" data-id="${esc(id)}" aria-pressed="${id===selCourse}"><div class="ico">${ic('study')}</div><div style="flex:1">${esc(x.title)}<small>${s.done} of ${plural(s.mods,'module')} · ${s.p}%</small></div></button>`}).join('')}</section>`:''}
   ${profile}${revs}</div>
   <div class="stack">${detail}</div></div>
 </div></section>`;
}
function courseDlg(id){
 const c=id?S.study[id]:null;
 openDlg(`<h2 id="dlgTitle">${c?'Edit course':'Add a course'}</h2>
  <label class="f">Degree or course name<input type="text" id="c-title" name="title" value="${esc(c?.title||'')}" placeholder="BSc Computer Science" required maxlength="120"></label>
  <div class="two"><label class="f">Type<select id="c-kind" name="kind">${opts(KINDS,c?.kind||'degree')}</select></label><label class="f">Started<input type="date" id="c-start" name="start" value="${esc(c?.start||'')}"></label></div>
  <label class="f">School or platform<input type="text" id="c-inst" name="inst" value="${esc(c?.inst||'')}" placeholder="University, college or online platform" maxlength="120"></label>
  ${c?'':`<div class="two"><label class="f">How is it split?<select id="c-word" name="word">${opts([['year','Years'],['level','Levels'],['semester','Semesters'],['stage','Stages'],['term','Terms'],['unit','Units']],'year')}</select></label><label class="f">How many?<input type="number" id="c-n" name="n" min="1" max="20" value="3" inputmode="numeric"></label></div>`}
  <div class="acts">${c?'<button type="button" class="btn ghost danger" data-act="delDoc" data-c="study" data-confirm="Tap again to delete">Delete course</button>':''}<button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Save</button></div>`,fd=>{
  const title=String(fd.get('title')||'').trim();if(!title){toast('Name the course');return false}
  const b={title,kind:String(fd.get('kind')),start:String(fd.get('start')||''),inst:String(fd.get('inst')||'').trim()};
  if(c){put('study',id,{...clone(c),...b});return}
  const w=String(fd.get('word')||'year'),n=Math.max(1,Math.min(20,parseInt(fd.get('n'))||1)),W=w[0].toUpperCase()+w.slice(1);
  const nc=nid();selCourse=nc;put('study',nc,{...b,word:w,levels:[...Array(n)].map((_,i)=>({id:nid(),name:`${W} ${i+1}`,modules:[]})),created:new Date().toISOString()});
 },id);
}
function quizDlg(){
 const a=pref('study').ans||{};
 openDlg(`<h2 id="dlgTitle">How do you learn best?</h2><div class="qz">${QUIZ.map(q=>`<fieldset><legend>${esc(q.q)}</legend>${q.o.map(([v,l])=>`<label><input type="radio" name="${q.k}" value="${v}"${a[q.k]===v?' checked':''}>${esc(l)}</label>`).join('')}</fieldset>`).join('')}</div>
  <div class="acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">See my methods</button></div>`,fd=>{
  const ans={};for(const q of QUIZ){const v=fd.get(q.k);if(!v){toast('Answer every question');return false}ans[q.k]=String(v)}
  put('prefs','study',{...clone(pref('study')),ans});toast('Your study profile is ready');
 });
}

/* ---------- Gym ---------- */
const GYM_T=[
 {name:'Home full body',place:'home',ex:[['Squats',3,'15'],['Push-ups',3,'10'],['Glute bridges',3,'15'],['Reverse lunges',3,'10 each leg'],['Plank',3,'40 s'],['Burpees',3,'8']]},
 {name:'Home core and cardio',place:'home',ex:[['Jumping jacks',3,'45 s'],['Mountain climbers',3,'30 s'],['Bicycle crunches',3,'20'],['Side plank',3,'30 s each side'],['High knees',3,'30 s']]},
 {name:'Gym push',place:'gym',ex:[['Bench press',4,'8'],['Overhead press',3,'8'],['Incline dumbbell press',3,'10'],['Lateral raises',3,'12'],['Triceps pushdown',3,'12']]},
 {name:'Gym pull',place:'gym',ex:[['Deadlift',3,'5'],['Lat pulldown',3,'10'],['Seated cable row',3,'10'],['Face pulls',3,'15'],['Biceps curls',3,'12']]},
 {name:'Gym legs',place:'gym',ex:[['Back squat',4,'8'],['Romanian deadlift',3,'10'],['Leg press',3,'12'],['Walking lunges',3,'10 each leg'],['Calf raises',4,'15']]}];
const PLACES=[['home','Home'],['gym','Gym']];
function vGym(){
 const plans=Object.entries(S.gymPlans).filter(([,p])=>gymPlace==='all'||p.place===gymPlace).sort(([,a],[,b])=>(a.created||'').localeCompare(b.created||''));
 const logs=Object.entries(S.gymLogs).sort(([,a],[,b])=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));
 const wk=ymd(addDays(new Date(),-6)),wkL=logs.filter(([,l])=>l.date>=wk),mo=ymd().slice(0,7);
 const pr={};for(const[,l]of logs)for(const e of l.ex||[])for(const s of e.sets||[]){const w=+s.w||0;if(w>(pr[e.n]?.w||0))pr[e.n]={w,date:l.date}}
 const prs=Object.entries(pr).sort((a,b)=>b[1].w-a[1].w).slice(0,8);
 const names=new Set(Object.values(S.gymPlans).map(p=>p.name));
 const tmpl=GYM_T.filter(x=>(gymPlace==='all'||x.place===gymPlace)&&!names.has(x.name));
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Gym</h1><p>Home or gym: build routines, log every set and watch your strength climb.</p></div><button class="btn pri" data-act="editPlan">New routine</button></div>
  <div class="chips" role="group" aria-label="Where you train">${[['all','All'],...PLACES].map(([v,l])=>`<button data-act="gymPlace" data-v="${v}" aria-pressed="${gymPlace===v}">${l}</button>`).join('')}</div>
  <section class="card" style="margin-bottom:16px"><div class="figs3"><div><b>${wkL.length}</b><span>Workouts, last 7 days</span></div><div><b>${wkL.reduce((s,[,l])=>s+(+l.min||0),0)}</b><span>Minutes, last 7 days</span></div><div><b>${logs.filter(([,l])=>(l.date||'').startsWith(mo)).length}</b><span>Workouts this month</span></div></div></section>
  <h2 style="font:400 32px var(--serif);margin:10px 0 14px">My routines</h2>
  ${plans.length?`<div class="g3">${plans.map(([id,p])=>`<article class="card goal"><div class="gh"><div class="ico">${ic('gym')}</div><div style="flex:1"><div class="meta">${p.place==='home'?'Home':'Gym'} · ${plural((p.ex||[]).length,'exercise')}</div><h3>${esc(p.name)}</h3></div></div><ul class="ms">${(p.ex||[]).slice(0,5).map(e=>`<li><span>${esc(e.n)}</span><span class="mute" style="margin-left:auto;text-decoration:none">${esc(e.sets)} × ${esc(e.reps)}</span></li>`).join('')}${(p.ex||[]).length>5?`<li class="mute">and ${p.ex.length-5} more</li>`:''}</ul><div class="gact"><button class="btn pri" data-act="startWO" data-id="${esc(id)}">Start workout</button><button class="btn lt" data-act="editPlan" data-id="${esc(id)}">Edit</button></div></article>`).join('')}</div>`:empty('gym','No routines yet. Add one of the ready-made routines below or build your own.')}
  ${tmpl.length?`<h2 style="font:400 32px var(--serif);margin:30px 0 14px">Ready-made routines</h2><div class="g3">${tmpl.map(x=>`<article class="card goal"><div class="meta">${x.place==='home'?'Home, no equipment':'Gym'}</div><h3>${esc(x.name)}</h3><p class="mute" style="font-size:15px">${x.ex.map(e=>esc(e[0])).join(', ')}</p><div class="gact"><button class="btn br" data-act="addTmpl" data-n="${esc(x.name)}">Add to my routines</button></div></article>`).join('')}</div>`:''}
  <div class="g2" style="margin-top:30px">
   <section class="card"><div class="ct"><h2>History</h2></div>${logs.length?logs.slice(0,12).map(([id,l])=>{const sets=(l.ex||[]).reduce((s,e)=>s+(e.sets||[]).length,0),vol=(l.ex||[]).reduce((s,e)=>s+(e.sets||[]).reduce((a,x)=>a+(+x.w||0)*(parseInt(x.r)||0),0),0);return `<div class="row"><div class="ico">${ic('gym')}</div><div class="grow">${esc(l.plan||'Workout')}<small>${fmt(l.date,{weekday:'short',day:'numeric',month:'short'})} · ${plural(sets,'set')}${l.min?' · '+esc(l.min)+' min':''}</small></div>${vol?`<span class="amt">${Math.round(vol).toLocaleString()} kg</span>`:''}${xbtn('delDocX',`data-c="gymLogs" data-id="${esc(id)}" data-confirm="Tap again to delete"`,'Delete workout')}</div>`}).join(''):'<p class="note">No workouts logged yet. Press Start workout on a routine.</p>'}</section>
   <section class="card"><div class="ct"><h2>Personal records</h2></div>${prs.length?prs.map(([n,v])=>`<div class="row"><div class="grow">${esc(n)}<small>${fmt(v.date)}</small></div><span class="amt">${v.w} kg</span></div>`).join(''):'<p class="note">Log weights in your workouts and your best lifts show up here.</p>'}</section>
  </div>
 </div></section>`;
}
function planDlg(id){
 const p=id?S.gymPlans[id]:null;
 openDlg(`<h2 id="dlgTitle">${p?'Edit routine':'New routine'}</h2>
  <div class="two"><label class="f">Name<input type="text" id="p-name" name="name" value="${esc(p?.name||'')}" placeholder="Upper body" required maxlength="80"></label><label class="f">Where<select id="p-place" name="place">${opts(PLACES,p?.place||'gym')}</select></label></div>
  <label class="f">Exercises, one per line: name | sets | reps<textarea id="p-ex" name="ex" style="min-height:170px" placeholder="Push-ups | 3 | 12&#10;Squats | 4 | 10&#10;Plank | 3 | 45 s">${esc((p?.ex||[]).map(e=>`${e.n} | ${e.sets} | ${e.reps}`).join('\n'))}</textarea></label>
  <div class="acts">${p?'<button type="button" class="btn ghost danger" data-act="delDoc" data-c="gymPlans" data-confirm="Tap again to delete">Delete</button>':''}<button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Save routine</button></div>`,fd=>{
  const name=String(fd.get('name')||'').trim();if(!name){toast('Name the routine');return false}
  const ex=String(fd.get('ex')||'').split('\n').map(l=>l.split('|').map(s=>s.trim())).filter(a=>a[0]).map(([n,s,r])=>({n:n.slice(0,80),sets:Math.max(1,Math.min(20,parseInt(s)||3)),reps:(r||'10').slice(0,30)}));
  if(!ex.length){toast('Add at least one exercise');return false}
  put('gymPlans',id||nid(),{...clone(p),name,place:String(fd.get('place')),ex,created:p?.created||new Date().toISOString()});
 },id);
}
let woRow=null;
function woDlg(id){
 const p=S.gymPlans[id];if(!p)return;
 const last=Object.values(S.gymLogs).filter(l=>l.planId===id).sort((a,b)=>(b.ts||0)-(a.ts||0))[0];
 const lastW=n=>last?.ex?.find(e=>e.n===n)?.sets?.[0]?.w||'';
 woRow=(i,j,r,w)=>`<div class="setr"><span>${j+1}</span><input type="text" name="r${i}_${j}" id="r${i}_${j}" value="${esc(r)}" aria-label="Reps, set ${j+1}" maxlength="20"><input type="number" name="w${i}_${j}" id="w${i}_${j}" value="${esc(w)}" placeholder="kg" step="0.5" min="0" inputmode="decimal" aria-label="Weight in kilograms, set ${j+1}"></div>`;
 openDlg(`<h2 id="dlgTitle">${esc(p.name)}</h2><p class="note">Fill in what you actually did. Leave weight empty for bodyweight moves.${last?` Weights start from your last session on ${fmt(last.date)}.`:''}</p>
  ${(p.ex||[]).map((e,i)=>`<div class="ex"><h3>${esc(e.n)} <span class="mute sm-t" style="font-weight:600">target ${esc(e.sets)} × ${esc(e.reps)}</span></h3><div class="setr" style="margin-bottom:2px"><span>Set</span><span>Reps</span><span>Weight, kg</span></div><div id="sets-${i}">${[...Array(+e.sets||1)].map((_,j)=>woRow(i,j,e.reps,lastW(e.n))).join('')}</div><button type="button" class="btn ghost sm" data-act="addSet" data-i="${i}" data-r="${esc(e.reps)}">Add a set</button></div>`).join('')}
  <div class="two"><label class="f">Minutes<input type="number" id="wo-min" name="min" value="45" min="0" max="600" inputmode="numeric"></label><label class="f">Date<input type="date" id="wo-date" name="date" value="${ymd()}"></label></div>
  <label class="f">Notes<input type="text" id="wo-note" name="note" placeholder="How did it feel?" maxlength="300"></label>
  <div class="acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Finish workout</button></div>`,fd=>{
  const ex=(p.ex||[]).map((e,i)=>{const sets=[];for(let j=0;j<60;j++){if(!fd.has('r'+i+'_'+j))break;const r=String(fd.get('r'+i+'_'+j)||'').trim(),w=String(fd.get('w'+i+'_'+j)||'').trim();if(r||w)sets.push({r,w:w?Math.max(0,+w):''})}return{n:e.n,sets}}).filter(e=>e.sets.length);
  if(!ex.length){toast('Log at least one set');return false}
  const dt=String(fd.get('date')||ymd());
  put('gymLogs',nid(),{date:isDate(dt)?dt:ymd(),ts:Date.now(),planId:id,plan:p.name,place:p.place,ex,min:Math.max(0,+fd.get('min')||0),note:String(fd.get('note')||'').trim()});
  toast('Workout logged. Strong work.');buzz('ok');
 });
}

/* ---------- Business ---------- */
const BSEC=[['problem','Problem','What pain or need are you solving?'],['customer','Customers','Who exactly has this problem?'],['solution','Solution','What you offer and how it solves the problem'],['value','Value proposition','One sentence: why choose you over anyone else'],['market','Market','How many customers, what they spend, is it growing'],['channels','Channels','How customers find and buy from you'],['revenue','Revenue','How you make money, and your prices'],['costs','Costs','Start-up costs and monthly running costs'],['metrics','Key numbers','The three numbers you track every week'],['risks','Risks','What could kill this business, and your plan'],['team','Team','Who does what, and skills you still need'],['milestones','Milestones','What happens in the next 30, 90 and 365 days']];
const EDGE=['Price','Quality','Speed','Customer service','Brand and trust','Location and access','Technology','Unique offer'];
const BEST=['Talked to at least 10 potential customers','Can say the value in one sentence','Know your top 3 competitors and their prices','Tested your price with real buyers','Know your cost and profit per sale','Have a first version people paid for','One sales channel works reliably','Business registered and tax-ready','Separate business bank account','Track your key numbers every week','Have 3+ months of running costs covered','Ask every customer for feedback'];
const S15=[['0','–'],['1','1'],['2','2'],['3','3'],['4','4'],['5','5']];
function bizStats(v){const filled=BSEC.filter(([k])=>String(v.sec?.[k]||'').trim()).length,best=BEST.filter((_,i)=>v.best?.[i]).length,you=v.edge?.you||[],them=v.edge?.them||[];const wins=EDGE.filter((_,i)=>(+you[i]||0)>(+them[i]||0)&&+them[i]),gaps=EDGE.filter((_,i)=>(+them[i]||0)>(+you[i]||0)&&+you[i]);return{filled,pp:Math.round(filled/BSEC.length*100),best,bp:Math.round(best/BEST.length*100),wins,gaps,ys:[...you].reduce((s,x)=>s+(+x||0),0),ts:[...them].reduce((s,x)=>s+(+x||0),0)}}
function vBusiness(){
 const V=Object.entries(S.biz).sort(([,a],[,b])=>(a.created||'').localeCompare(b.created||''));
 if(!selBiz||!S.biz[selBiz])selBiz=V[0]?.[0]||null;
 const v=selBiz?S.biz[selBiz]:null,st=v?bizStats(v):null,k=`biz|${esc(selBiz)}|`;
 const detail=v?`<section class="card"><div class="detail-head">${ring(st.pp,'var(--yel)',76)}<div style="flex:1 1 200px"><div class="meta">Plan ${st.filled} of ${BSEC.length} sections · best practice ${st.bp}%</div><h2>${esc(v.name)}</h2>${v.line?`<p class="mute" style="margin-top:4px">${esc(v.line)}</p>`:''}</div><button class="btn lt sm" data-act="editBiz" data-id="${esc(selBiz)}">Edit</button></div></section>
  <section class="card"><div class="ct"><h2>Business plan</h2><span class="lnk">Saves when you leave a box</span></div><div class="secs">${BSEC.map(([s,l,h])=>`<label class="f">${l}<textarea id="bs-${s}" data-b="${k}sec.${s}" placeholder="${esc(h)}" style="min-height:88px" maxlength="4000">${esc(v.sec?.[s]||'')}</textarea></label>`).join('')}</div></section>
  <section class="card"><div class="ct"><h2>Competitors</h2></div>
   ${(v.comps||[]).map(c=>`<div class="row" style="align-items:flex-start"><div class="ico">${esc((c.name||'?')[0].toUpperCase())}</div><div class="grow"><b style="font-weight:700">${esc(c.name)}</b>${c.price?` <span class="tag">${esc(c.price)}</span>`:''}<small>Strong at: ${esc(c.str||'–')}</small><small>Weak at: ${esc(c.weak||'–')}</small></div>${xbtn('liDel',`data-k="biz|${esc(selBiz)}|comps" data-i="${esc(c.id)}"`,'Remove '+c.name)}</div>`).join('')}
   <form class="add" data-add="comp" style="margin-top:10px"><input type="text" name="name" id="cp-n" placeholder="Competitor" aria-label="Competitor name" maxlength="80"><input type="text" name="str" id="cp-s" placeholder="What they do well" aria-label="Strengths" maxlength="200"><input type="text" name="weak" id="cp-w" placeholder="Where they fall short" aria-label="Weaknesses" maxlength="200"><input type="text" name="price" id="cp-p" placeholder="Price" aria-label="Price" style="flex:0 1 110px" maxlength="40"><button class="btn br sm" type="submit">Add</button></form>
  </section>
  <section class="card"><div class="ct"><h2>Competitive edge</h2><span class="lnk">Rate 1 to 5: you against your strongest rival</span></div>
   <div class="sc h"><span></span><span>You</span><span>Rival</span><span></span></div>
   ${EDGE.map((e,i)=>{const y=+v.edge?.you?.[i]||0,t=+v.edge?.them?.[i]||0;return `<div class="sc"><span>${e}</span><select id="ey-${i}" data-num="1" data-b="${k}edge.you.${i}" aria-label="You: ${e}">${opts(S15,y)}</select><select id="et-${i}" data-num="1" data-b="${k}edge.them.${i}" aria-label="Rival: ${e}">${opts(S15,t)}</select><span class="bb" aria-hidden="true"><i style="width:${y*20}%;background:var(--yel)"></i><i style="width:${t*20}%;background:var(--brown)"></i></span></div>`}).join('')}
   <div class="figs3" style="margin-top:16px"><div><b>${st.ys} vs ${st.ts}</b><span>Total, you against rival</span></div><div><b style="font:700 16px/1.3 var(--sans)">${st.wins.length?esc(st.wins.join(', ')):'–'}</b><span>Where you win</span></div><div><b style="font:700 16px/1.3 var(--sans);color:var(--rust)">${st.gaps.length?esc(st.gaps.join(', ')):'–'}</b><span>Gaps to close</span></div></div>
   <p class="note" style="margin-top:12px">${st.wins.length?`Lead with ${esc(st.wins[0].toLowerCase())} in your marketing and protect it.`:'Score both columns to see where your edge is.'} ${st.gaps.length?`Either fix ${esc(st.gaps[0].toLowerCase())}, or choose customers who care less about it.`:''}</p>
  </section>
  <section class="card"><div class="ct"><h2>Best practice checklist</h2><span class="amt">${st.best}/${BEST.length}</span></div><div class="prog" style="margin-bottom:12px"><i style="width:${st.bp}%"></i></div>
   <ul class="ms">${BEST.map((b,i)=>`<li class="${v.best?.[i]?'done':''}"><button class="tick sm" data-act="best" data-i="${i}" aria-pressed="${!!v.best?.[i]}" aria-label="Done: ${esc(b)}">${ck}</button><span>${esc(b)}</span></li>`).join('')}</ul></section>
  ${aiBox('b'+selBiz,v.ai,'Ask Claude to assess my edge','For example: should I compete on price or on service?')}`
  :`<section class="card">${empty('business','Draft your whole business here: the plan, competitors, your competitive edge and a best-practice checklist.','<button class="btn pri sm" data-act="editBiz">Start a business plan</button>')}</section>`;
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Business</h1><p>Draft the whole business, size up competitors and sharpen your edge.</p></div><button class="btn pri" data-act="editBiz">New business</button></div>
  <div class="split"><div class="stack">${V.length?`<section class="card"><div class="ct"><h2>Your ventures</h2></div>${V.map(([id,x])=>{const s=bizStats(x);return `<button class="pick" data-act="selBiz" data-id="${esc(id)}" aria-pressed="${id===selBiz}"><div class="ico">${ic('business')}</div><div style="flex:1">${esc(x.name)}<small>Plan ${s.pp}% · checklist ${s.bp}%</small></div></button>`}).join('')}</section>`:''}</div><div class="stack">${detail}</div></div>
 </div></section>`;
}
function bizDlg(id){
 const v=id?S.biz[id]:null;
 openDlg(`<h2 id="dlgTitle">${v?'Edit business':'New business'}</h2>
  <label class="f">Business name<input type="text" id="v-name" name="name" value="${esc(v?.name||'')}" placeholder="Name or working title" required maxlength="80"></label>
  <label class="f">One line: what it does and for whom<input type="text" id="v-line" name="line" value="${esc(v?.line||'')}" placeholder="Fresh lunch delivery for office workers" maxlength="200"></label>
  <div class="acts">${v?'<button type="button" class="btn ghost danger" data-act="delDoc" data-c="biz" data-confirm="Tap again to delete">Delete</button>':''}<button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Save</button></div>`,fd=>{
  const name=String(fd.get('name')||'').trim();if(!name){toast('Name the business');return false}
  const nb=id||nid();if(!id)selBiz=nb;put('biz',nb,{...clone(v),name,line:String(fd.get('line')||'').trim(),created:v?.created||new Date().toISOString()});
 },id);
}

/* ---------- Savings ---------- */
function potSaved(p){return(p.tx||[]).reduce((s,t)=>s+(+t.amt||0),0)}
function vSavings(){
 const pots=Object.entries(S.pots).sort(([,a],[,b])=>(a.created||'').localeCompare(b.created||''));
 const total=pots.reduce((s,[,p])=>s+potSaved(p),0),target=pots.reduce((s,[,p])=>s+(+p.target||0),0);
 const tx=pots.flatMap(([,p])=>(p.tx||[]).map(t=>({...t,pot:p.name}))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0)).slice(0,12);
 const mo=ymd().slice(0,7),moIn=pots.reduce((s,[,p])=>s+(p.tx||[]).filter(t=>(t.date||'').startsWith(mo)).reduce((a,t)=>a+(+t.amt||0),0),0);
 return `<section class="band"><div class="wrap">
  <div class="head"><div><div class="eyebrow">Current savings</div><div class="bigmoney">${money(total)}</div><p>${target?`${Math.round(total/target*100)}% of ${money(target)} across ${plural(pots.length,'pot')} · `:''}${moIn>=0?'+':''}${money(moIn)} this month</p></div>
   <div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap"><label class="f" style="min-width:120px">Currency<select id="s-cur">${opts(CURS.map(c=>[c,c]),cur())}</select></label><button class="btn pri" data-act="editPot">New savings pot</button></div></div>
  ${pots.length?`<div class="g3">${pots.map(([id,p])=>{const s=potSaved(p),t=+p.target||0,pc=t?Math.min(100,Math.round(s/t*100)):0,c=col(p.color||PAL[0]);let pace='';if(t&&s<t&&isDate(p.due)){const m=Math.max(1,(parseYmd(p.due)-new Date())/(864e5*30.44));pace=parseYmd(p.due)<new Date()?`The date has passed. Set a new one, or keep going.`:`Save ${money(Math.ceil((t-s)/m))} a month to reach it by ${fmt(p.due)}`}else if(t&&s>=t)pace='Target reached. Raise it, or start the next one.';return `<article class="card pot" style="--c:${c}"><div class="meta"><span class="dot"></span>${esc(p.name)}<button class="x" style="margin-left:auto" data-act="editPot" data-id="${esc(id)}" aria-label="Edit ${esc(p.name)}">${ic('edit')}</button></div><div class="pc">${t?pc+'%':money(s)}</div><div class="prog"><i style="width:${pc}%"></i></div><div class="meta">${money(s)}${t?' of '+money(t):''}</div>${pace?`<p class="note">${pace}</p>`:''}<div class="gact"><button class="btn pri sm" data-act="potTx" data-id="${esc(id)}" data-s="1">Add money</button><button class="btn br sm" data-act="potTx" data-id="${esc(id)}" data-s="-1">Withdraw</button></div></article>`}).join('')}</div>`
   :empty('savings','Create a pot for each thing you are saving for: an emergency fund, a car, school fees, a trip, your first investment. Any target you like.','<button class="btn pri sm" data-act="editPot">New savings pot</button>')}
  ${tx.length?`<section class="card" style="margin-top:16px"><div class="ct"><h2>Recent activity</h2></div>${tx.map(t=>`<div class="row"><div class="ico">${ic('savings')}</div><div class="grow">${esc(t.note||(t.amt>=0?'Deposit':'Withdrawal'))}<small>${esc(t.pot)} · ${fmt(t.date)}</small></div><span class="amt${t.amt<0?' neg':''}">${t.amt>=0?'+':''}${money(t.amt)}</span></div>`).join('')}</section>`:''}
 </div></section>`;
}
function potDlg(id){
 const p=id?S.pots[id]:null;
 openDlg(`<h2 id="dlgTitle">${p?'Edit pot':'New savings pot'}</h2>
  <label class="f">What are you saving for?<input type="text" id="pt-name" name="name" value="${esc(p?.name||'')}" placeholder="Emergency fund" required maxlength="80"></label>
  <div class="two"><label class="f">Target (${esc(cur())})<input type="number" id="pt-target" name="target" value="${esc(p?.target||'')}" min="0" step="any" inputmode="decimal"></label><label class="f">By when<input type="date" id="pt-due" name="due" value="${esc(p?.due||'')}"></label></div>
  <label class="f">Colour<select id="pt-color" name="color">${opts(DEF_AREAS.map(a=>[a.color,a.name+' tone']),p?.color||PAL[Object.keys(S.pots).length%PAL.length])}</select></label>
  <div class="acts">${p?'<button type="button" class="btn ghost danger" data-act="delDoc" data-c="pots" data-confirm="Tap again to delete">Delete pot</button>':''}<button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Save</button></div>`,fd=>{
  const name=String(fd.get('name')||'').trim();if(!name){toast('Name the pot');return false}
  const target=Math.max(0,+fd.get('target')||0);
  put('pots',id||nid(),{...clone(p),name,target,due:String(fd.get('due')||''),color:String(fd.get('color')),tx:p?.tx||[],created:p?.created||new Date().toISOString()});
 },id);
}
function txDlg(id,sign){
 const p=S.pots[id];if(!p)return;
 openDlg(`<h2 id="dlgTitle">${sign>0?'Add money to':'Withdraw from'} ${esc(p.name)}</h2>
  <div class="two"><label class="f">Amount (${esc(cur())})<input type="number" id="tx-amt" name="amt" min="0" step="any" inputmode="decimal" required></label><label class="f">Date<input type="date" id="tx-date" name="date" value="${ymd()}"></label></div>
  <label class="f">Note<input type="text" id="tx-note" name="note" placeholder="${sign>0?'Salary, side hustle, round-up…':'What was it for?'}" maxlength="120"></label>
  <div class="acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">${sign>0?'Add money':'Withdraw'}</button></div>`,fd=>{
  const a=Math.abs(+fd.get('amt')||0);if(!a||!isFinite(a)){toast('Enter an amount');return false}
  const before=potSaved(p),dt=String(fd.get('date')||ymd());
  const o=mut('pots',id,o=>{arrP(o,'tx').push({id:nid(),date:isDate(dt)?dt:ymd(),ts:Date.now(),amt:a*sign,note:String(fd.get('note')||'').trim()})});
  const t=+o.target||0;
  if(sign>0&&t&&before<t&&potSaved(o)>=t){burst();buzz('ok');toast(`You reached your ${o.name} target.`)}else toast(sign>0?'Saved. Every deposit counts.':'Withdrawal recorded');
 });
}

/* ---------- Partner ---------- */
const LANGS=[['','Not sure yet'],['words','Words of affirmation'],['time','Quality time'],['gifts','Receiving gifts'],['acts','Acts of service'],['touch','Physical touch']];
const LANGTIP={words:'Tell them specifically what you appreciate, often and out loud.',time:'Give undivided, phone-free time. Plan it like it matters, because it does.',gifts:'Small, thoughtful things that show you were thinking of them.',acts:'Take something off their plate without being asked.',touch:'Hugs, holding hands, sitting close. Small and often beats rare and big.'};
const IDEAS=['Cook a new recipe together','Sunrise or sunset walk','Picnic in a park','Plan a weekend away together','Phone-free dinner with deep questions','Take a class together: dance, art or cooking','Write each other a letter','Visit a museum or gallery','Stargazing night','Revisit the place you first met'];
function nextAnnual(d){if(!isDate(d))return null;const[,m,dd]=d.split('-').map(Number),n=new Date();let x=new Date(n.getFullYear(),m-1,dd);if(ymd(x)<ymd(n))x=new Date(n.getFullYear()+1,m-1,dd);return dayDiff(ymd(n),ymd(x))}
function vPartner(){
 const p=pref('partner'),k='prefs|partner|',logs=Object.entries(S.partnerLog).sort(([,a],[,b])=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));
 const checks=logs.filter(([,l])=>l.kind==='check'),dates=logs.filter(([,l])=>l.kind==='date');
 const r8=checks.slice(0,8),avg=r8.length?(r8.reduce((s,[,l])=>s+(+l.score||0),0)/r8.length).toFixed(1):'–';
 const together=`<div class="g2">
  <section class="card"><div class="ct"><h2>Your person</h2></div><div class="stack" style="gap:12px">
   <label class="f">Their name<input type="text" id="pp-name" data-b="${k}name" value="${esc(p.name||'')}" placeholder="Name" maxlength="60"></label>
   <div class="two"><label class="f">Their love language<select id="pp-lang" data-b="${k}lang">${opts(LANGS,p.lang||'')}</select></label><label class="f">Yours<select id="pp-my" data-b="${k}myLang">${opts(LANGS,p.myLang||'')}</select></label></div>
   ${LANGTIP[p.lang]?`<p class="note">${LANGTIP[p.lang]}</p>`:''}
  </div></section>
  <section class="card"><div class="ct"><h2>Key dates</h2></div>
   ${(p.dates||[]).map(d=>{const n=nextAnnual(d.date);return `<div class="row"><div class="ico">${ic('cal')}</div><div class="grow">${esc(d.t)}<small>${fmt(d.date,{day:'numeric',month:'long'})}</small></div><span class="amt">${n===0?'Today':plural(n,'day')}</span>${xbtn('liDel',`data-k="${k}dates" data-i="${esc(d.id)}"`,'Remove '+d.t)}</div>`}).join('')}
   <form class="add" data-add="pdate" style="margin-top:10px"><input type="text" name="t" id="pd-t" placeholder="Birthday, anniversary…" aria-label="Occasion" maxlength="80"><input type="date" name="date" id="pd-d" aria-label="Date" style="flex:0 1 170px"><button class="btn br sm" type="submit">Add</button></form>
  </section>
  <section class="card"><div class="ct"><h2>Things they love</h2></div>${listUI('prefs','partner','loves',p.loves,{ph:'Food, places, little things'})}</section>
  <section class="card"><div class="ct"><h2>Date ideas</h2><button class="btn ghost sm" data-act="ideas">Add ideas</button></div>${listUI('prefs','partner','ideas',p.ideas,{check:true,ph:'Add a date idea'})}</section>
  <section class="card"><div class="ct"><h2>Relationship check-in</h2><span class="lnk">Recent average ${avg} of 5</span></div>
   <div class="mute sm-t">How connected do you feel this week?</div>
   <div class="scale" role="group" aria-label="Connection">${['Distant','Off','Okay','Close','Very close'].map((l,i)=>`<button data-act="pScore" data-v="${i+1}" aria-pressed="${pScore===i+1}"><b>${i+1}</b>${l}</button>`).join('')}</div>
   <label class="f">What is going well, and what needs attention?<textarea id="p-note" style="min-height:72px" maxlength="2000"></textarea></label>
   <button class="btn pri" style="margin-top:12px" data-act="pCheck">Save check-in</button>
   ${checks.slice(0,4).map(([id,l])=>`<div class="row"><div class="grow">Connection ${esc(l.score)} of 5<small>${fmt(l.date)}${l.text?' · '+esc(l.text):''}</small></div>${xbtn('delDocX',`data-c="partnerLog" data-id="${esc(id)}" data-confirm="Tap again to delete"`,'Delete check-in')}</div>`).join('')}
  </section>
 </div>`;
 const finding=`<div class="g2">
  <section class="card"><div class="ct"><h2>Must-haves</h2></div>${listUI('prefs','partner','must',p.must,{ph:'Kindness, ambition, shared faith…'})}</section>
  <section class="card"><div class="ct"><h2>Nice to have</h2></div>${listUI('prefs','partner','nice',p.nice,{ph:'Loves travel, good cook…'})}</section>
  <section class="card"><div class="ct"><h2>Dealbreakers</h2></div>${listUI('prefs','partner','deal',p.deal,{ph:'Dishonesty, wants no children…'})}</section>
  <section class="card"><div class="ct"><h2>My values and the life I want</h2></div><textarea id="pp-values" data-b="${k}values" placeholder="What matters most to you, and what does a great partnership look like in ten years?" style="min-height:150px" maxlength="5000">${esc(p.values||'')}</textarea></section>
  <section class="card"><div class="ct"><h2>Becoming the partner I want to attract</h2></div>${listUI('prefs','partner','grow',p.grow,{check:true,ph:'Get my finances in order, heal old patterns…'})}</section>
  <section class="card"><div class="ct"><h2>Dating notes</h2></div>
   <form class="add" data-add="pdatelog"><input type="text" name="who" id="pl-who" placeholder="Who or where" aria-label="Who or where" maxlength="80"><select name="score" id="pl-score" aria-label="How it felt" style="flex:0 1 140px">${opts([['5','Great'],['4','Good'],['3','Okay'],['2','Meh'],['1','Not for me']],'3')}</select><input type="text" name="text" id="pl-text" placeholder="Green or red flags, notes" aria-label="Notes" maxlength="400"><button class="btn br sm" type="submit">Add</button></form>
   ${dates.slice(0,10).map(([id,l])=>`<div class="row"><div class="ico">${ic('partner')}</div><div class="grow">${esc(l.who||'Date')}<small>${fmt(l.date)}${l.text?' · '+esc(l.text):''}</small></div><span class="amt">${esc(l.score)}/5</span>${xbtn('delDocX',`data-c="partnerLog" data-id="${esc(id)}" data-confirm="Tap again to delete"`,'Delete note')}</div>`).join('')}
  </section>
 </div>`;
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Partner</h1><p>${ptab==='together'?'Nurture the relationship you have: the dates that matter, what they love, and regular check-ins.':'Get clear on who you are looking for, and grow into the partner you want to be.'}</p></div></div>
  <div class="chips" role="group" aria-label="Partner mode"><button data-act="ptab" data-v="together" aria-pressed="${ptab==='together'}">In a relationship</button><button data-act="ptab" data-v="finding" aria-pressed="${ptab==='finding'}">Finding a partner</button></div>
  ${ptab==='together'?together:finding}
 </div></section>`;
}

/* ---------- Travel ---------- */
const PACK=['Passport or ID','Tickets and bookings','Phone and charger','Power bank','Travel adapter','Medication','Toiletries','Clothes for each day','Comfortable shoes','Cash and cards','Travel insurance details','Reusable water bottle'];
function tripStatus(t){const d=ymd();if(!isDate(t.start))return'Dates not set';if(d<t.start){const n=dayDiff(d,t.start);return`In ${plural(n,'day')}`}if(isDate(t.end)&&d>t.end)return'Trip done';const n=dayDiff(t.start,d)+1,m=isDate(t.end)?dayDiff(t.start,t.end)+1:0;return m?`Day ${n} of ${m}`:'Happening now'}
function vTravel(){
 const T=Object.entries(S.trips).sort(([,a],[,b])=>(a.start||'9999').localeCompare(b.start||'9999'));
 if(!selTrip||!S.trips[selTrip])selTrip=(T.find(([,t])=>!t.end||t.end>=ymd())||T[0])?.[0]||null;
 const t=selTrip?S.trips[selTrip]:null,k=`trips|${esc(selTrip)}|`;
 let detail;
 if(t){const spent=(t.exp||[]).reduce((s,e)=>s+(+e.amt||0),0),bud=+t.budget||0,bp=bud?Math.min(100,Math.round(spent/bud*100)):0;
  const it=[...(t.it||[])].sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.time||'').localeCompare(b.time||''));const byD={};for(const x of it)(byD[x.date||'']=byD[x.date||'']||[]).push(x);
  detail=`<section class="card"><div class="detail-head"><div class="ico" style="width:68px;height:68px;border-radius:22px;background:radial-gradient(circle at 35% 30%,#fdecb0,#e2a654);color:var(--onyel)">${ic('travel')}</div><div style="flex:1 1 200px"><div class="meta">${esc(t.dest||'')}${isDate(t.start)?' · '+fmt(t.start)+(isDate(t.end)?' to '+fmt(t.end):''):''}</div><h2>${esc(t.name)}</h2></div><span class="tag y">${tripStatus(t)}</span><button class="btn lt sm" data-act="editTrip" data-id="${esc(selTrip)}">Edit</button></div></section>
  <div class="g2">
   <section class="card"><div class="ct"><h2>Budget</h2><span class="amt${bud&&spent>bud?' neg':''}">${money(spent)}${bud?' of '+money(bud):''}</span></div>
    <label class="f">Total budget (${esc(cur())})<input type="number" id="tb-${esc(selTrip)}" data-b="${k}budget" data-num="1" value="${esc(t.budget||'')}" min="0" step="any" inputmode="decimal"></label>
    <div class="prog" style="margin:14px 0"><i style="width:${bp}%"></i></div>
    ${(t.exp||[]).map(e=>`<div class="row"><div class="grow">${esc(e.t)}</div><span class="amt">${money(+e.amt||0)}</span>${xbtn('liDel',`data-k="${k}exp" data-i="${esc(e.id)}"`,'Remove '+e.t)}</div>`).join('')}
    <form class="add" data-add="exp" style="margin-top:10px"><input type="text" name="t" id="te-t" placeholder="Flights, hotel, food…" aria-label="Expense" maxlength="80"><input type="number" name="amt" id="te-a" placeholder="Amount" step="any" min="0" inputmode="decimal" aria-label="Amount" style="flex:0 1 130px"><button class="btn br sm" type="submit">Add</button></form>
   </section>
   <section class="card"><div class="ct"><h2>Packing list</h2><button class="btn ghost sm" data-act="pack">Add essentials</button></div>${listUI('trips',selTrip,'pack',t.pack,{check:true,ph:'Add something to pack'})}</section>
  </div>
  <section class="card"><div class="ct"><h2>Itinerary</h2></div>
   ${Object.entries(byD).map(([d,xs])=>`<div style="margin-bottom:12px"><div class="meta" style="color:var(--gold)">${d?fmt(d,{weekday:'long',day:'numeric',month:'short'}):'Any day'}</div>${xs.map(x=>`<div class="row"><span class="amt" style="min-width:58px">${esc(x.time||'')}</span><div class="grow">${esc(x.t)}</div>${xbtn('liDel',`data-k="${k}it" data-i="${esc(x.id)}"`,'Remove '+x.t)}</div>`).join('')}</div>`).join('')}
   <form class="add" data-add="it"><input type="text" name="t" id="ti-x" placeholder="Flight, check-in, tour, dinner…" aria-label="Plan" maxlength="160"><input type="date" name="date" id="ti-d" value="${esc(t.start||'')}" aria-label="Day" style="flex:0 1 170px"><input type="time" name="time" id="ti-t" aria-label="Time" style="flex:0 1 130px"><button class="btn br sm" type="submit">Add</button></form>
  </section>
  <section class="card"><div class="ct"><h2>Notes</h2></div><textarea id="tn-${esc(selTrip)}" data-b="${k}notes" placeholder="Bookings, addresses, visa notes, ideas" style="min-height:120px" maxlength="8000">${esc(t.notes||'')}</textarea></section>`}
 else detail=`<section class="card">${empty('travel','Plan a trip end to end: dates, budget and spending, a day-by-day itinerary and a packing list.','<button class="btn pri sm" data-act="editTrip">Plan a trip</button>')}</section>`;
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Travel</h1><p>Plan trips end to end, and keep a bucket list of everywhere you will go.</p></div><button class="btn pri" data-act="editTrip">New trip</button></div>
  <div class="split"><div class="stack">
   ${T.length?`<section class="card"><div class="ct"><h2>Trips</h2></div>${T.map(([id,x])=>`<button class="pick" data-act="selTrip" data-id="${esc(id)}" aria-pressed="${id===selTrip}"><div class="ico">${ic('travel')}</div><div style="flex:1">${esc(x.name)}<small>${esc(x.dest||'')}${x.dest?' · ':''}${tripStatus(x)}</small></div></button>`).join('')}</section>`:''}
   <section class="card"><div class="ct"><h2>Bucket list</h2></div>${listUI('prefs','travel','bucket',pref('travel').bucket,{check:true,ph:'Somewhere you will go'})}</section>
  </div><div class="stack">${detail}</div></div>
 </div></section>`;
}
function tripDlg(id){
 const t=id?S.trips[id]:null;
 openDlg(`<h2 id="dlgTitle">${t?'Edit trip':'New trip'}</h2>
  <div class="two"><label class="f">Trip name<input type="text" id="tr-name" name="name" value="${esc(t?.name||'')}" placeholder="Zanzibar getaway" required maxlength="80"></label><label class="f">Destination<input type="text" id="tr-dest" name="dest" value="${esc(t?.dest||'')}" placeholder="City, country" maxlength="80"></label></div>
  <div class="two"><label class="f">Leave<input type="date" id="tr-start" name="start" value="${esc(t?.start||'')}"></label><label class="f">Return<input type="date" id="tr-end" name="end" value="${esc(t?.end||'')}"></label></div>
  <label class="f">Budget (${esc(cur())})<input type="number" id="tr-bud" name="budget" value="${esc(t?.budget||'')}" min="0" step="any" inputmode="decimal"></label>
  <div class="acts">${t?'<button type="button" class="btn ghost danger" data-act="delDoc" data-c="trips" data-confirm="Tap again to delete">Delete trip</button>':''}<button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Save trip</button></div>`,fd=>{
  const name=String(fd.get('name')||'').trim();if(!name){toast('Name the trip');return false}
  const st=String(fd.get('start')||''),en=String(fd.get('end')||'');
  if(isDate(st)&&isDate(en)&&en<st){toast('The return date is before you leave');return false}
  const tid=id||nid();if(!id)selTrip=tid;
  put('trips',tid,{...clone(t),name,dest:String(fd.get('dest')||'').trim(),start:st,end:en,budget:Math.max(0,+fd.get('budget')||0),created:t?.created||new Date().toISOString()});
 },id);
}

/* ---------- Modes hub ---------- */
function vModes(){
 const nb=Object.keys(S.routine).length,dueN=dueTopics().length,sv=Object.values(S.pots).reduce((s,p)=>s+potSaved(p),0);
 const nextTrip=Object.values(S.trips).filter(t=>isDate(t.start)&&t.start>=ymd()).sort((a,b)=>a.start.localeCompare(b.start))[0];
 const M=[['day','Day map',nb?plural(nb,'block')+' mapped':'Map wake to sleep','Your whole day, block by block.','day'],['study','Knowledge bank',dueN?plural(dueN,'review')+' due':plural(Object.keys(S.study).length,'course'),'Degrees, modules and how you learn best.','study'],['gym','Gym',plural(Object.values(S.gymLogs).filter(l=>l.date>=ymd(addDays(new Date(),-6))).length,'workout')+' this week','Home and gym routines with every set logged.','gym'],['business','Business',plural(Object.keys(S.biz).length,'venture'),'Plan, competitors and your competitive edge.','business'],['savings','Savings',money(sv)+' saved','Pots for everything you are building toward.','savings'],['partner','Partner',pref('partner').name?esc(pref('partner').name):'Finding or together','Love, dates and growing together.','partner'],['travel','Travel',nextTrip?`${esc(nextTrip.name)} · ${tripStatus(nextTrip)}`:'Plan your next trip','Trips, budgets, itineraries and packing.','travel'],['goals','Goals',plural(Object.values(S.goals).filter(g=>!g.done).length,'active goal'),'Every goal, no ceiling.','goals'],['habits','Habits',plural(Object.keys(S.habits).length,'habit'),'Daily actions and streaks.','habits'],['wheel','Life wheel','Balance across your areas','Where life is full and where it needs care.','wheel'],['journal','Journal','Notes and weekly reviews','Reflect, learn, adjust.','journal'],['setup','Settings','Name, areas, reminders, backup','Make Compass yours.','setup']];
 return `<section class="band"><div class="wrap"><div class="head"><div><h1>All modes</h1><p>Every part of your life, in one place.</p></div></div>
  <div class="mgrid">${M.map(([h,n,s,d,il])=>`<a class="card" href="#${h}"><div class="ill">${ILL[il]||''}</div><h2>${n}</h2><p>${d}</p><b>${s}</b></a>`).join('')}</div></div></section>`;
}

/* ---------- Goals, habits, wheel, journal ---------- */
function vGoals(){
 const all=Object.entries(S.goals);
 const list=sortGoals(all.filter(([,g])=>!g.done&&(filter==='all'||g.area===filter)));
 const done=all.filter(([,g])=>g.done&&(filter==='all'||g.area===filter)).sort(([,x],[,y])=>(y.doneAt||'').localeCompare(x.doneAt||''));
 const cnt=id=>all.filter(([,g])=>!g.done&&g.area===id).length;
 const card=([id,g])=>{const a=areaOf(g.area),c=col(a.color),p=prog(g),ms=g.ms||[];return `<article class="card goal" style="--c:${c}">
  <div class="gh">${ring(p,c)}<div style="flex:1"><div class="meta"><span class="dot"></span>${esc(a.name)}${g.size&&g.size!=='step'?` <span class="tag${g.size==='moonshot'?' g':''}">${SIZES[g.size]||''}</span>`:''}</div><h3 style="margin-top:4px">${esc(g.title)}</h3></div><button class="star" data-act="star" data-id="${esc(id)}" aria-pressed="${!!g.focus}" aria-label="Pin ${esc(g.title)} to Today"><svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg></button></div>
  ${g.why?`<p class="why">“${esc(g.why)}”</p>`:''}
  <div><div class="prog"><i style="width:${p}%"></i></div><div class="meta" style="margin-top:7px">${ms.length?`${ms.filter(m=>m.done).length} of ${plural(ms.length,'step')}`:g.done?'Achieved':'No steps yet. Edit to break it down.'}${g.due?' · '+dueTxt(g):''}</div></div>
  ${ms.length?`<ul class="ms">${ms.map(m=>`<li class="${m.done?'done':''}"><button class="tick sm" data-act="ms" data-g="${esc(id)}" data-m="${esc(m.id)}" aria-pressed="${!!m.done}" aria-label="Done: ${esc(m.t)}">${ck}</button><span>${esc(m.t)}</span></li>`).join('')}</ul>`:''}
  <div class="gact"><button class="btn lt sm" data-act="editGoal" data-id="${esc(id)}">Edit</button><button class="btn br sm" data-act="doneGoal" data-id="${esc(id)}">${g.done?'Reopen':'Mark achieved'}</button></div></article>`};
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Goals</h1><p>${plural(all.filter(([,g])=>!g.done).length,'active goal')} · ${all.filter(([,g])=>g.done).length} achieved. No ceiling: set steps, stretches and moonshots.</p></div><button class="btn pri" data-act="editGoal">New goal</button></div>
  <div class="chips" role="group" aria-label="Filter by area"><button data-act="filter" data-a="all" aria-pressed="${filter==='all'}">All areas</button>${areas().map(a=>`<button data-act="filter" data-a="${esc(a.id)}" aria-pressed="${filter===a.id}" style="--c:${col(a.color)}"><span class="dot"></span>${esc(a.name)}${cnt(a.id)?' '+cnt(a.id):''}</button>`).join('')}</div>
  ${list.length?`<div class="glist">${list.map(card).join('')}</div>`:empty('goals',filter==='all'?'No active goals. A good goal is specific, has a date and starts with a small first step.':'No active goals in this area yet.',`<button class="btn pri sm" data-act="editGoal" data-area="${filter==='all'?'':esc(filter)}">Set a goal</button>`)}
  ${done.length?`<details class="done-list"><summary>Achieved (${done.length})</summary><div class="glist">${done.map(card).join('')}</div></details>`:''}
 </div></section>`;
}
function vHabits(){
 const t=ymd(),days=[...Array(7)].map((_,i)=>addDays(new Date(),i-6));
 const list=Object.entries(S.habits).sort(([,x],[,y])=>(x.created||'').localeCompare(y.created||''));
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Habits</h1><p>Tap a day to mark it done. Streaks skip the days a habit is not scheduled.</p></div><button class="btn pri" data-act="editHabit">New habit</button></div>
  ${list.length?list.map(([id,h])=>{const a=areaOf(h.area),s=streak(h);return `<div class="card hab" style="--c:${col(a.color)}">
   <div><h3><span class="dot"></span>${esc(h.title)}</h3><div class="sub">${esc(a.name)} · ${(h.days?.length&&h.days.length<7)?h.days.map(d=>DAYN[d]).join(', '):'Every day'}<br><b>${s}-day streak</b> · ${rate30(h)}% over 30 days</div></div>
   <div class="week">${days.map(d=>{const k=ymd(d),on=!!h.done?.[k],sc=sched(h,d),pre=h.created&&k<h.created;const cls=[!sc?'off':'',sc&&!on&&k<t&&!pre?'miss':'',k===t?'today':''].join(' ');return `<button class="${cls}" data-act="hab" data-id="${esc(id)}" data-d="${k}" aria-pressed="${on}" aria-label="${DAYN[d.getDay()]} ${d.getDate()}, ${esc(h.title)}">${DAYN[d.getDay()].toUpperCase()} <b>${d.getDate()}</b></button>`}).join('')}</div>
   <button class="btn ghost sm edit" data-act="editHabit" data-id="${esc(id)}">Edit</button></div>`}).join(''):empty('habits','No habits yet. Try one tiny action per weak area: a ten-minute walk, saving a fixed amount, one message to a friend.','<button class="btn pri sm" data-act="editHabit">Add a habit</button>')}
 </div></section>`;
}
function vWheel(){
 const sc=scores(),keys=Object.keys(S.wheel).sort(),prevKey=keys.filter(k=>k<ymd()).pop(),prev=prevKey?S.wheel[prevKey].scores||{}:null;
 const hist=keys.slice(-12).map(k=>{const s=S.wheel[k].scores||{},v=areas().map(a=>s[a.id]).filter(x=>x>0);return{k,avg:v.length?v.reduce((a,b)=>a+b,0)/v.length:0}});
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Life wheel</h1><p>Rate how each area feels right now, from 1 (struggling) to 10 (thriving). Today's ratings ${S.wheel[ymd()]?'are saved':'save when you move a slider'}.</p></div></div>
  <div class="wgrid">
   <section class="card"><div class="wheelbox"><svg class="lw" role="img" aria-label="Life wheel with your ratings for each area"></svg></div></section>
   <section class="card">${areas().map(a=>{const v=sc[a.id]||0,d=prev&&v&&prev[a.id]?v-prev[a.id]:0;return `<div class="slide" style="--c:${col(a.color)}"><div class="tp"><span class="dot"></span><label for="r-${esc(a.id)}">${esc(a.name)}</label>${d?`<span class="delta">${d>0?'+':''}${d} since ${fmt(prevKey)}</span>`:''}<output id="o-${esc(a.id)}" class="${v?'':'nr'}">${v||'Not rated'}</output></div>${a.hint?`<div class="mute sm-t">${esc(a.hint)}</div>`:''}<input type="range" id="r-${esc(a.id)}" data-area="${esc(a.id)}" min="1" max="10" step="1" value="${v||5}"></div>`}).join('')}</section>
  </div>
  <section class="card" style="margin-top:16px"><div class="ct"><h2>Balance over time</h2><span class="lnk">Average rating each time you check in</span></div>
  ${hist.length>1?`<div class="hist">${hist.map(x=>`<div><em>${x.avg.toFixed(1)}</em><u><i style="height:${x.avg*10}%"></i></u><span>${fmt(x.k)}</span></div>`).join('')}</div>`:empty('wheel',hist.length?'One rating saved so far. Re-rate next week to see your trend.':'No ratings yet. Move the sliders above to draw your wheel.')}
  </section>
 </div></section>`;
}
function vJournal(){
 const isSun=new Date().getDay()===0;
 const items=[...Object.entries(S.journal).map(([id,e])=>({id,...e})),...Object.entries(S.checkins).filter(([,c])=>String(c.note||'').trim()).map(([k,c])=>({id:'ci-'+k,date:k,kind:'reflection',text:c.note,ts:0}))].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));
 const form=jkind==='note'?`<label class="f">Entry<textarea id="j-text" name="text" required placeholder="What is on your mind?" maxlength="10000"></textarea></label><label class="f">Life area<select id="j-area" name="area">${areaOpts('')}</select></label>`
  :`<label class="f">Wins this week<textarea id="j-wins" name="wins" placeholder="Big or small, write them down" maxlength="5000"></textarea></label><label class="f">What I learned<textarea id="j-lessons" name="lessons" placeholder="What worked, what didn't" maxlength="5000"></textarea></label><label class="f">Focus for next week<textarea id="j-next" name="next" placeholder="One to three priorities" maxlength="5000"></textarea></label>`;
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Journal</h1><p>${isSun?"It's Sunday, a good day for your weekly review.":'Notes, daily reflections and weekly reviews in one place.'}</p></div></div>
  <div class="jgrid">
   <form id="jform" class="card"><div class="tabsw" role="group" aria-label="Entry type"><button type="button" class="btn ${jkind==='note'?'lt':''}" data-act="jkind" data-k="note" aria-pressed="${jkind==='note'}">Note</button><button type="button" class="btn ${jkind==='review'?'lt':''}" data-act="jkind" data-k="review" aria-pressed="${jkind==='review'}">Weekly review</button></div>${form}<button class="btn pri" type="submit">Save entry</button></form>
   <section class="card">${items.length?items.slice(0,jlimit).map(e=>{const a=e.area?areaOf(e.area):null;const label=e.kind==='review'?'Weekly review':e.kind==='reflection'?'Daily reflection':'Note';return `<article class="row entry" style="align-items:flex-start"><div class="ico">${ic(e.kind==='review'?'cal':e.kind==='reflection'?'sun':'journal')}</div><div class="grow"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="font:400 22px var(--serif)">${label}</b><span class="mute sm-t">${esc(fmt(e.date,{weekday:'short',day:'numeric',month:'short'}))}${a?' · '+esc(a.name):''}</span>${e.kind!=='reflection'?`<span style="margin-left:auto">${xbtn('delDocX',`data-c="journal" data-id="${esc(e.id)}" data-confirm="Tap again to delete"`,'Delete entry')}</span>`:''}</div>${e.kind==='review'?`<dl>${e.wins?`<dt>Wins</dt><dd>${esc(e.wins)}</dd>`:''}${e.lessons?`<dt>Learned</dt><dd>${esc(e.lessons)}</dd>`:''}${e.next?`<dt>Next week</dt><dd>${esc(e.next)}</dd>`:''}</dl>`:`<p class="tx">${esc(e.text)}</p>`}</div></article>`}).join('')+(items.length>jlimit?`<button class="btn" style="margin-top:14px" data-act="more">Show older entries</button>`:''):empty('journal','Your journal is empty. Write a note, or answer the reflection prompt on Today.')}</section>
  </div>
 </div></section>`;
}

/* ---------- Settings ---------- */
function vSetup(){
 const n=k=>Object.keys(S[k]).length,st=S.settings||{};
 const standalone=!IN_CLAUDE;
 return `<section class="band"><div class="wrap">
  <div class="head"><div><h1>Settings</h1><p>Your name, the life areas you care about, reminders, Claude, and your data.</p></div></div>
  <div class="setgrid">
   <section class="card"><h2>You</h2><label class="f">Your first name<input type="text" id="s-name" value="${esc(st.name||'')}" placeholder="Used in your greeting" autocomplete="given-name" maxlength="40"></label>
    <label class="f">Currency for savings and travel<select id="s-cur">${opts(CURS.map(c=>[c,c]),cur())}</select></label>
   </section>
   <section class="card"><h2>Life areas</h2><p class="note">Rename, recolour, add or remove. Goals in a removed area move to No area.</p>
    <div>${areas().map((a,i)=>`<div class="arow"><input type="color" id="ac-${i}" data-ai="${i}" data-k="color" value="${col(a.color)}" aria-label="Colour for ${esc(a.name)}"><input type="text" id="an-${i}" data-ai="${i}" data-k="name" value="${esc(a.name)}" aria-label="Area name" maxlength="30"><button class="btn ghost danger sm" data-act="rmArea" data-i="${i}" data-confirm="Tap to confirm" aria-label="Remove ${esc(a.name)}">Remove</button></div>`).join('')}</div>
    <div><button class="btn br" data-act="addArea">Add an area</button></div>
   </section>
   ${standalone?`<section class="card"><h2>Reminders</h2>
    <label class="switch">Remind me when each day-map block starts<input type="checkbox" id="s-remind" ${st.remind?'checked':''}></label>
    <label class="f">Remind me<select id="s-lead">${opts([['0','Right at the start'],['5','5 minutes before'],['10','10 minutes before'],['15','15 minutes before']],st.remindLead||0)}</select></label>
    <label class="switch">Evening reflection reminder<small>30 minutes before your sleep time</small><input type="checkbox" id="s-evening" ${st.remindEvening?'checked':''}></label>
    <p class="note" id="remindNote">${NATIVE?'Reminders arrive even when Compass is closed.':ELN?'Reminders arrive while Compass is open or running in the tray.':'Reminders arrive while this page is open.'}</p>
    ${ELN?`<label class="switch">Keep running in the tray when closed<small>So reminders still arrive</small><input type="checkbox" id="s-tray" ${st.tray?'checked':''}></label><label class="switch">Open Compass when ${ELN.platform==='darwin'?'you log in':'Windows starts'}<input type="checkbox" id="s-login" ${st.openAtLogin?'checked':''}></label>`:''}
   </section>`:''}
   <section class="card"><h2>Ask Claude</h2>
    ${IN_CLAUDE?`<p class="note">Ask Claude in Study and Business uses your Claude account here. No key needed.</p>`:`<p class="note">Optional. Paste an Anthropic API key to get tailored study plans and business assessments. Usage is billed to your Anthropic account. The key ${ELN?'is encrypted and ':''}stays on this device and is never included in backups. Every built-in feature works without it.</p>
    <label class="f" for="s-key">${hasKey?'API key saved. Paste a new one to replace it.':'Anthropic API key'}</label><div class="secret"><input type="password" id="s-key" placeholder="${hasKey?'••••••••••••••••':'sk-ant-…'}" autocomplete="off" spellcheck="false"><button class="btn br sm" data-act="saveKey">Save</button></div>
    <label class="f">Model<select id="s-model">${opts(MODELS,st.model||MODELS[0][0])}</select></label>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${hasKey?'<button class="btn sm" data-act="testKey">Test connection</button><button class="btn ghost danger sm" data-act="clearKey" data-confirm="Tap again to remove">Remove key</button>':''}</div>
    <p class="note" id="keyMsg" aria-live="polite">${keyMsg}</p>
    <p class="note">Get a key at <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener" style="color:var(--yel)">console.anthropic.com</a>.</p>`}
   </section>
   <section class="card"><h2>Your data</h2><p>${mode==='cloud'?'Saved privately to your Claude account, so it follows you across devices.':NATIVE||ELN?'Saved privately on this device. Nothing is sent anywhere. To move it to another phone or computer, save a backup file here and restore it there.':'Saved in this browser only.'}</p>
    <p class="mute sm-t">${plural(n('goals'),'goal')} · ${plural(n('habits'),'habit')} · ${plural(Object.keys(S.routine).length,'day block')} · ${plural(n('study'),'course')} · ${plural(n('gymLogs'),'workout')} · ${plural(n('biz'),'business','businesses')} · ${plural(n('pots'),'savings pot')} · ${plural(n('trips'),'trip')} · ${plural(n('journal'),'journal entry','journal entries')}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn lt" data-act="export">${IN_CLAUDE?'Copy backup':'Save backup file'}</button>${IN_CLAUDE?'':'<button class="btn br" data-act="importFile">Restore from file</button>'}</div>
    <details><summary class="mute sm-t" style="cursor:pointer;min-height:40px;display:flex;align-items:center">Restore by pasting a backup instead</summary><label class="f" for="imp" style="margin-top:8px">Paste a backup<textarea id="imp" placeholder="Paste a backup you copied earlier"></textarea></label><button class="btn" style="margin-top:8px" data-act="importPaste">Restore pasted backup</button></details>
    ${mode==='local'?'<div><button class="btn ghost danger sm" data-act="wipe" data-confirm="Tap again: this deletes everything on this device">Delete all data on this device</button></div>':''}
   </section>
   ${installState!=='unavailable'?`<section class="card"><h2>Desktop app</h2><p class="note">Install Compass as its own app with a window and icon on this computer.</p><button class="btn pri" data-act="install">${installState==='installed'?'Open the desktop app':'Install as desktop app'}</button></section>`:''}
   <section class="card"><h2>About</h2><p class="note">Compass ${APP_VERSION} · ${{android:'Android',ios:'iPhone',desktop:ELN?.platform==='darwin'?'macOS':ELN?.platform==='linux'?'Linux':'Windows',claude:'Claude',web:'Browser'}[PLATFORM]||PLATFORM}. Your data is yours: no accounts, no tracking, no ads.</p>${mode==='local'&&!IN_CLAUDE?`<button class="btn ghost sm" data-act="replayOnb">Show the welcome tour again</button>`:''}</section>
  </div>
 </div></section>`;
}
const VIEWS={today:vToday,day:vDay,goals:vGoals,habits:vHabits,wheel:vWheel,journal:vJournal,study:vStudy,gym:vGym,business:vBusiness,savings:vSavings,partner:vPartner,travel:vTravel,modes:vModes,setup:vSetup};

/* ---------- wheel ---------- */
let draft={};
const wheelRO=new ResizeObserver(es=>{for(const e of es)drawWheel(e.target)});
function drawWheel(svg){
 const w=svg.clientWidth;if(!w)return;
 const sc={...scores(),...draft},A=areas(),n=A.length||1;
 const lab=w>=280,m=lab?Math.min(68,w*0.2):6,R=w/2-m,cx=w/2,h=w,cy=h/2,r0=R*0.17,gap=0.03;
 svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.style.height=h+'px';
 const pt=(r,a)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
 const sec=(r1,r2,a0,a1)=>{const L=a1-a0>Math.PI?1:0,[x0,y0]=pt(r2,a0),[x1,y1]=pt(r2,a1),[x2,y2]=pt(r1,a1),[x3,y3]=pt(r1,a0);return`M${x0} ${y0}A${r2} ${r2} 0 ${L} 1 ${x1} ${y1}L${x2} ${y2}A${r1} ${r1} 0 ${L} 0 ${x3} ${y3}Z`};
 let out=`<defs><radialGradient id="wglow"><stop offset="0" stop-color="#f2c46d" stop-opacity=".3"/><stop offset=".6" stop-color="#e2a654" stop-opacity=".08"/><stop offset="1" stop-color="#e2a654" stop-opacity="0"/></radialGradient><radialGradient id="wcore" cx=".35" cy=".3"><stop offset="0" stop-color="#fff0bd"/><stop offset="1" stop-color="#c98a45"/></radialGradient></defs><circle cx="${cx}" cy="${cy}" r="${R*1.2}" fill="url(#wglow)"/>`;
 for(let k=2;k<=10;k+=2)out+=`<circle cx="${cx}" cy="${cy}" r="${r0+(R-r0)*k/10}" fill="none" stroke="rgb(246 221 134/.13)" stroke-width="1" ${k===10?'':'stroke-dasharray="2 5"'}/>`;
 A.forEach((a,i)=>{const a0=-Math.PI/2-Math.PI/n+i*2*Math.PI/n+gap,a1=a0+2*Math.PI/n-2*gap,v=Math.max(0,Math.min(10,+sc[a.id]||0)),c=col(a.color);
  out+=`<path class="w" data-go="${esc(a.id)}" d="${sec(r0,R,a0,a1)}" fill="rgb(255 235 205/.04)"/>`;
  if(v)out+=`<path class="w" data-go="${esc(a.id)}" d="${sec(r0,r0+(R-r0)*v/10,a0,a1)}" fill="${c}" fill-opacity=".93"/>`;
  if(lab){const mid=(a0+a1)/2,[x,y]=pt(R+13,mid),cs=Math.cos(mid),anc=Math.abs(cs)<0.3?'middle':cs>0?'start':'end',dy=Math.sin(mid)>0.3?14:Math.sin(mid)<-0.3?-14:0;const nm=a.name.length>11?a.name.slice(0,10)+'…':a.name;
   out+=`<text x="${x}" y="${y+dy}" text-anchor="${anc}" fill="#f5ecdd" font-size="13" font-weight="700" font-family="Manrope,sans-serif">${esc(nm)}<tspan x="${x}" dy="20" font-size="22" font-family="'Instrument Serif',serif" font-weight="400" fill="${c}">${v||'–'}</tspan></text>`}});
 out+=`<circle cx="${cx}" cy="${cy}" r="${r0-4}" fill="url(#wcore)"/>`;
 svg.innerHTML=out;
}

/* ---------- render ---------- */
function typing(){const a=document.activeElement;return!!a&&$('#main').contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.type!=='checkbox'}
const needsOnb=()=>mode==='local'&&!S.settings?.onboarded&&!hasAnyData();
function render(){
 if(loaded.size<NEED)return;
 if(typing()){deferred=true;return}
 deferred=false;draft={};
 const m=$('#main'),y=m.scrollTop,onb=onbActive;
 document.body.classList.toggle('onboarding',onb);
 m.innerHTML=onb?vOnboard():(VIEWS[view]||vToday)();
 m.scrollTop=y;
 for(const s of m.querySelectorAll('svg.lw')){wheelRO.observe(s);drawWheel(s)}
 placeClimb();
 const hub=['study','gym','business','savings','partner','travel','wheel','journal','setup','modes'].includes(view)?'modes':view;
 for(const a of document.querySelectorAll('#side a,#tabs a,#top a')){const h=a.getAttribute('href').slice(1);if(h===view||(a.closest('#tabs')&&h===hub))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 if(lastClick){const{act,ds}=lastClick;lastClick=null;for(const el of m.querySelectorAll(`[data-act="${act}"]`)){if(Object.entries(ds).every(([k,v])=>el.dataset[k]===v)){if(el.getAttribute('aria-pressed')==='true'){el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}break}}}
 badge();
}
function placeClimb(){const svg=$('#climb');if(!svg)return;const path=svg.querySelector('#trail'),mk=svg.querySelector('#climbMark');if(!path||!mk)return;const host=svg.closest('[data-climb]');const p=Math.max(0,Math.min(1,+(host?.dataset.climb??0.06)));try{const L=path.getTotalLength(),q=path.getPointAtLength(L*p);mk.setAttribute('transform',`translate(${q.x} ${q.y})`);const tag=mk.querySelector('g');if(tag&&q.x>700)tag.setAttribute('transform',`translate(${-14-(+tag.querySelector('rect').getAttribute('width'))} -34)`)}catch{}}
function refocus(id){const a=document.activeElement;if(a&&a.blur)a.blur();render();if(id){const el=document.getElementById(id);el?.focus()}}
document.addEventListener('focusout',()=>setTimeout(()=>{if(deferred)render()},0));
function route(){const h=location.hash.slice(1);const v=VIEWS[h]?h:'today';const changed=v!==view;view=v;if(changed){deferred=false;const m=$('#main');if(document.activeElement&&m.contains(document.activeElement))document.activeElement.blur();m.scrollTop=0;enter()}render()}
function enter(){const m=$('#main');m.classList.add('enter');clearTimeout(enterTimer);enterTimer=setTimeout(()=>m.classList.remove('enter'),1400)}
addEventListener('hashchange',route);
let tt;function toast(s){const el=$('#toast');el.textContent=s;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),3400)}
function banner(s){const el=$('#banner');el.textContent=s;el.style.display=s?'block':'none'}
function burst(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const c=$('#burst'),x=c.getContext('2d'),W=c.width=innerWidth*devicePixelRatio,H=c.height=innerHeight*devicePixelRatio;c.style.width=innerWidth+'px';c.style.height=innerHeight+'px';
 const cols=['#f6dd86','#e2a654','#fff3c8','#c9873f','#a5b98d','#e8a59a'],ps=[...Array(90)].map(()=>({x:W/2,y:H*.42,vx:(Math.random()-.5)*16*devicePixelRatio,vy:(-Math.random()*15-4)*devicePixelRatio,r:(Math.random()*4+2)*devicePixelRatio,c:cols[Math.floor(Math.random()*cols.length)],rot:Math.random()*6,vr:(Math.random()-.5)*.3,s:Math.random()<.5}));
 let f=0;(function tick(){x.clearRect(0,0,W,H);for(const p of ps){p.vy+=.45*devicePixelRatio;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=Math.max(0,1-f/80);x.fillStyle=p.c;if(p.s)x.fillRect(-p.r,-p.r/2,p.r*2,p.r);else{x.beginPath();x.arc(0,0,p.r,0,7);x.fill()}x.restore()}if(++f<84)requestAnimationFrame(tick);else x.clearRect(0,0,W,H)})();
}
function buzz(kind){if(!NATIVE)return;const h=plug('Haptics');if(!h)return;(kind==='ok'?h.notification({type:'SUCCESS'}):h.impact({style:'LIGHT'})).catch(()=>{})}

/* ---------- dialogs ---------- */
const dlg=$('#dlg'),dform=$('#dlgForm');let onSave=null;
function openDlg(html,save,id){dform.innerHTML=html;onSave=save;dform.dataset.id=id||'';if(!dlg.open)dlg.showModal();dform.scrollTop=0;setTimeout(()=>{const f=dform.querySelector('input[type=text],input[type=number]');if(f&&matchMedia('(pointer:fine)').matches)f.focus()},40)}
dform.addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(dform);if(onSave&&onSave(fd)!==false)dlg.close()});
dlg.addEventListener('close',()=>{onSave=null;if(deferred)render()});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
function goalDlg(id,area){
 const g=id?S.goals[id]:null;
 openDlg(`<h2 id="dlgTitle">${g?'Edit goal':'New goal'}</h2>
  <label class="f">What do you want to achieve?<input type="text" id="g-title" name="title" value="${esc(g?.title||'')}" placeholder="Run a 10 km race" required maxlength="140"></label>
  <div class="two"><label class="f">Life area<select id="g-area" name="area">${areaOpts(g?.area??area??areas()[0]?.id)}</select></label><label class="f">Size<select id="g-size" name="size">${opts(Object.entries(SIZES),g?.size||'step')}</select></label></div>
  <label class="f">Why it matters to you<textarea id="g-why" name="why" style="min-height:72px" placeholder="Your reason keeps you going on hard days" maxlength="600">${esc(g?.why||'')}</textarea></label>
  <label class="f">Target date<input type="date" id="g-due" name="due" value="${esc(g?.due||'')}"></label>
  <label class="f">Steps, one per line<textarea id="g-ms" name="ms" placeholder="Buy running shoes&#10;Run 3 km three times a week&#10;Sign up for a race" maxlength="6000">${esc((g?.ms||[]).map(m=>m.t).join('\n'))}</textarea></label>
  <div class="acts">${g?'<button type="button" class="btn ghost danger" data-act="delDoc" data-c="goals" data-confirm="Tap again to delete">Delete goal</button>':''}<button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Save goal</button></div>`,fd=>{
  const title=String(fd.get('title')||'').trim();if(!title){toast('Give your goal a name');return false}
  const old=g?.ms||[];const ms=String(fd.get('ms')||'').split('\n').map(s=>s.trim().slice(0,200)).filter(Boolean).map(t=>{const o=old.find(m=>m.t===t);return o?{...o}:{id:nid(),t,done:false}});
  put('goals',id||nid(),{...clone(g),title,area:String(fd.get('area')||''),size:String(fd.get('size')||'step'),why:String(fd.get('why')||'').trim(),due:String(fd.get('due')||''),ms,created:g?.created||ymd(),focus:g?.focus||false,done:g?.done||false});
  toast(g?'Goal updated':'Goal added');
 },id);
}
function habitDlg(id){
 const h=id?S.habits[id]:null,days=h?.days?.length?h.days:ALL;
 openDlg(`<h2 id="dlgTitle">${h?'Edit habit':'New habit'}</h2>
  <label class="f">Habit<input type="text" id="h-title" name="title" value="${esc(h?.title||'')}" placeholder="Walk for 20 minutes" required maxlength="120"></label>
  <label class="f">Life area<select id="h-area" name="area">${areaOpts(h?.area??areas()[0]?.id)}</select></label>
  <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;font-size:14px;margin-bottom:8px;color:var(--mute)">Which days?</legend><div class="days">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" id="h-d${d}" name="d" value="${d}"${days.includes(d)?' checked':''}><span>${DAYN[d].slice(0,2)}</span></label>`).join('')}</div></fieldset>
  <div class="acts">${h?'<button type="button" class="btn ghost danger" data-act="delDoc" data-c="habits" data-confirm="Tap again to delete">Delete habit</button>':''}<button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Save habit</button></div>`,fd=>{
  const title=String(fd.get('title')||'').trim();if(!title){toast('Name your habit');return false}
  const ds=fd.getAll('d').map(Number);if(!ds.length){toast('Pick at least one day');return false}
  put('habits',id||nid(),{...clone(h),title,area:String(fd.get('area')||''),days:ds.length===7?[]:ds.sort(),done:h?.done||{},created:h?.created||ymd()});
  toast(h?'Habit updated':'Habit added');
 },id);
}
function confirmImport(j,n){
 pendingImport=j;
 openDlg(`<h2 id="dlgTitle">Restore this backup?</h2><p>${j.saved?`Saved ${esc(new Date(j.saved).toLocaleString())}. `:''}It holds ${plural(n,'item')}.</p><p class="note">${mode==='cloud'?'Items in the backup are added to your account; anything with the same id is replaced.':'This replaces everything currently on this device. If you have data here you want to keep, save a backup of it first.'}</p>
  <div class="acts"><button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit">Restore</button></div>`,()=>{
  const j2=pendingImport;pendingImport=null;if(!j2)return;
  if(mode==='cloud'){let k=0;for(const c of COLS)for(const[id,v]of Object.entries(j2[c]||{})){if(/^[\w-]{1,60}$/.test(id)&&v&&typeof v==='object'&&!Array.isArray(v)){S[c]={...S[c],[id]:v};write(pathOf(c,id),v);k++}}if(j2.settings&&typeof j2.settings==='object'){S.settings=j2.settings;write(base+'/settings',j2.settings)}render();toast(`Restored ${plural(k,'item')}`);return}
  S.settings=null;for(const c of COLS)S[c]={};const k=adopt(j2);onbActive=false;if(S.settings)S.settings.onboarded=true;else S.settings={onboarded:true};
  flush(true);scheduleReminders();render();toast(`Restored ${plural(k,'item')}`);
 });
}
function readBackup(txt){let j;try{j=JSON.parse(txt)}catch{toast('That file is not a Compass backup');return}if(j?.app!=='compass'){toast('That file is not a Compass backup');return}let n=0;for(const c of COLS)n+=Object.keys(j[c]||{}).length;confirmImport(j,n)}

/* ---------- AI prompts ---------- */
function studyPrompt(cid,q){
 const c=S.study[cid],a=pref('study').ans,pl=a?studyPlan(a):null;
 const lines=(c.levels||[]).map(l=>`${l.name}:\n`+((l.modules||[]).map(m=>`- ${m.name}${m.code?' ('+m.code+')':''} [${(ST.find(s=>s[0]===(m.status||'todo'))||ST[0])[1]}${m.grade?', grade '+m.grade:''}]${(m.topics||[]).length?' topics: '+(m.topics||[]).map(t=>t.t+(t.learned?' (learned)':'')).join('; '):''}`).join('\n')||'- no modules added yet')).join('\n');
 return `You are an expert study coach helping a student plan how to study. Be practical, specific to their course and modules, and encouraging without fluff. Use short headings and bullet points, under 400 words.

Course: ${c.title} (${(KINDS.find(k=>k[0]===c.kind)||['','course'])[1]})${c.inst?' at '+c.inst:''}
Structure and progress:
${lines}

How they learn (from a quiz): ${a?QUIZ.map(x=>`${x.q} ${x.o.find(o=>o[0]===a[x.k])?.[1]||''}`).join(' | '):'not taken yet'}
${pl?`Methods already suggested: ${pl.m.map(k=>METHODS[k][0]).join(', ')}. Focus span about ${pl.ses[0]} minutes.`:''}
${q?`Their question: ${q}`:''}

Give: 1) what to prioritise right now, 2) a weekly study routine that fits how they learn, 3) the best method for each type of module they have, 4) how to use spaced repetition and active recall for this course, 5) one thing to start today.`;
}
function bizPrompt(id,q){
 const v=S.biz[id];
 return `You are a sharp, honest business advisor. Assess this business and its competitive edge. Be direct and specific, no generic filler. Use short headings and bullet points, under 450 words.

Business: ${v.name}${v.line?' — '+v.line:''}
Plan:
${BSEC.map(([k,l])=>`${l}: ${String(v.sec?.[k]||'').trim()||'(empty)'}`).join('\n')}
Competitors:
${(v.comps||[]).map(c=>`- ${c.name}: strong at ${c.str||'?'}; weak at ${c.weak||'?'}; price ${c.price||'?'}`).join('\n')||'- none listed'}
Self-rated edge, 1-5, you vs strongest rival: ${EDGE.map((e,i)=>`${e} ${+v.edge?.you?.[i]||'?'} vs ${+v.edge?.them?.[i]||'?'}`).join('; ')}
Best practices done: ${BEST.filter((_,i)=>v.best?.[i]).join('; ')||'none yet'}
Not yet done: ${BEST.filter((_,i)=>!v.best?.[i]).join('; ')}
${q?`Their question: ${q}`:''}

Give: 1) a verdict on their real competitive edge and whether it is defensible, 2) the biggest weaknesses or blind spots in the plan, 3) best practices from successful businesses in this space they should adopt, 4) three concrete next actions for the next 30 days. Point out the empty plan sections that matter most.`;
}

/* ---------- actions ---------- */
const POPS=new Set(['hab','ms','blk','liTog','best','star','ci','pScore']);
document.addEventListener('click',async e=>{
 const go=e.target.closest('path[data-go]');if(go){location.hash='#wheel';return}
 const b=e.target.closest('[data-act]');if(!b)return;
 if(b.tagName==='A')e.preventDefault();
 if(b.dataset.confirm&&!b.dataset.sure){b.dataset.sure=1;if(b.classList.contains('x')){b.classList.add('armed');b.setAttribute('aria-label',b.dataset.confirm);toast(b.dataset.confirm)}else b.textContent=b.dataset.confirm;setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.classList.remove('armed')}},4000);return}
 const d=b.dataset,act=d.act,t=ymd();
 if(POPS.has(act)){const ds={...d};delete ds.sure;lastClick={act,ds};buzz()}
 switch(act){
 case'ci':{const c=clone(S.checkins[t]);c[d.k]=c[d.k]===+d.v?null:+d.v;c.date=t;put('checkins',t,c);break}
 case'hab':{if(!S.habits[d.id])return;const h=clone(S.habits[d.id]);h.done=h.done||{};const was=!!h.done[d.d];if(was)delete h.done[d.d];else h.done[d.d]=true;const cut=ymd(addDays(new Date(),-800));for(const k in h.done)if(k<cut)delete h.done[k];put('habits',d.id,h);
  if(!was&&d.d===t){const now=new Date(),hs=Object.values(S.habits).filter(x=>sched(x,now));if(hs.length>1&&hs.every(x=>x.done?.[t])){burst();buzz('ok');toast('Every habit done today.')}}break}
 case'ms':{const g=clone(S.goals[d.g]);const m=g.ms?.find(x=>x.id===d.m);if(!m)return;m.done=!m.done;put('goals',d.g,g);if(g.ms.every(x=>x.done)&&!g.done)toast('All steps done. Mark the goal achieved when you are ready.');break}
 case'star':mut('goals',d.id,g=>{g.focus=!g.focus});break;
 case'doneGoal':{const g=mut('goals',d.id,g=>{g.done=!g.done;g.doneAt=g.done?t:'';if(g.done)g.focus=false});if(g.done){burst();buzz('ok');toast('Goal achieved. What is the next summit?')}break}
 case'editGoal':goalDlg(d.id||'',d.area||(view==='goals'&&filter!=='all'?filter:undefined));break;
 case'editHabit':habitDlg(d.id||'');break;
 case'close':dlg.close();break;
 case'delDoc':del(d.c,dform.dataset.id);dlg.close();toast('Deleted');break;
 case'delDocX':del(d.c,d.id);break;
 case'filter':filter=d.a;render();break;
 case'jkind':jkind=d.k;render();break;
 case'more':jlimit+=40;render();break;
 case'addArea':{const s=clone(S.settings||{});s.areas=clone(areas());if(s.areas.length>=16){toast('Sixteen areas is the most the wheel can show');return}s.areas.push({id:nid(),name:'New area',color:PAL[s.areas.length%PAL.length]});putSettings(s);setTimeout(()=>{const i=$(`#an-${s.areas.length-1}`);i?.focus();i?.select()},50);break}
 case'rmArea':{if(areas().length<=1){toast('Keep at least one area');return}const s=clone(S.settings||{});s.areas=clone(areas());s.areas.splice(+d.i,1);putSettings(s);break}
 case'export':{const txt=snapshot();if(IN_CLAUDE){navigator.clipboard?.writeText(txt).then(()=>toast('Backup copied. Paste it somewhere safe.'),()=>toast('Copy was blocked'));break}
  const name=`compass-backup-${t}.json`;
  try{if(ELN){const p=await ELN.saveFile(name,txt);if(p)toast('Backup saved')}
   else if(NATIVE){const w=await plug('Filesystem').writeFile({path:name,data:txt,directory:'CACHE',encoding:'utf8'});await plug('Share').share({title:'Compass backup',text:'My Compass backup',url:w.uri,dialogTitle:'Save your Compass backup'}).catch(err=>{if(!/cancel/i.test(err?.message||''))throw err})}
   else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Backup downloaded')}}
  catch(err){toast('Could not save the backup: '+(err?.message||'try again'))}break}
 case'importFile':if(ELN){try{const txt=await ELN.openFile();if(txt)readBackup(txt)}catch(err){toast('Could not open that file')}}else $('#fileIn').click();break;
 case'importPaste':{const v=$('#imp')?.value||'';if(!v.trim()){toast('Paste a backup first');return}readBackup(v);break}
 case'wipe':{S.settings=null;for(const c of COLS)S[c]={};onbStep=0;onbActive=true;selCourse=selBiz=selTrip=null;await flush(true);scheduleReminders();location.hash='#today';render();toast('Everything on this device was deleted');break}
 case'replayOnb':{onbStep=0;onbActive=true;$('#main').scrollTop=0;render();break}
 case'install':if(desk?.install){const f=installState==='installed'&&desk.install.open?desk.install.open():desk.install.request();f.then(r=>{if(r==='installed'){installState='installed';render()}},()=>toast('Install is not available here'))}break;
 case'saveKey':{const v=($('#s-key')?.value||'').trim();if(!v){toast('Paste your key first');return}if(!/^sk-ant-/.test(v)){keyMsg='<span class="errmsg">That does not look like an Anthropic key. Keys start with sk-ant-.</span>';render();return}await Key.set(v);hasKey=true;keyMsg='<span class="okmsg">Key saved on this device.</span>';render();break}
 case'clearKey':await Key.set('');hasKey=false;keyMsg='Key removed.';render();break;
 case'testKey':{keyMsg='Testing…';const el=$('#keyMsg');if(el)el.textContent='Testing…';try{const r=await llm('Reply with the single word: ready',400,null,'low');keyMsg=`<span class="okmsg">Connected. Claude says: ${esc(r.slice(0,40))}</span>`}catch(err){keyMsg=`<span class="errmsg">${esc(AIERR[err?.code]||err?.message||'Could not connect')}</span>`}render();break}
 /* onboarding */
 case'onbNext':{if(onbStep===0){const nm=($('#ob-name')?.value||'').trim().slice(0,40);const s=clone(S.settings||{});if(nm)s.name=nm;S.settings=s}if(onbStep===1){const w=$('#ob-wake')?.value||'06:00',sl=$('#ob-sleep')?.value||'22:00';S.prefs={...S.prefs,day:{...pref('day'),wake:w,sleep:sl}}}onbStep=Math.min(2,onbStep+1);document.activeElement?.blur();$('#main').innerHTML=vOnboard();$('#main').scrollTop=0;break}
 case'onbBack':onbStep=Math.max(0,onbStep-1);$('#main').innerHTML=vOnboard();break;
 case'onbSkip':case'onbDone':{if(onbStep===0){const nm=($('#ob-name')?.value||'').trim().slice(0,40);if(nm)S.settings={...(S.settings||{}),name:nm}}const s={...(S.settings||{}),onboarded:true};onbStep=0;onbActive=false;S.settings=s;write(base+'/settings',s);if(S.prefs.day)write(pathOf('prefs','day'),S.prefs.day);queueSave();document.body.classList.remove('onboarding');location.hash='#'+(d.v||'today');enter();render();break}
 /* generic lists */
 case'liTog':case'liDel':{const[c,id,...pp]=d.k.split('|'),path=pp.join('|');mut(c,id,o=>{const a=arrP(o,path),i=a.findIndex(x=>x.id===d.i);if(i<0)return;if(act==='liDel')a.splice(i,1);else a[i].done=!a[i].done});break}
 /* day map */
 case'dayPick':dayPick=+d.d===new Date().getDay()?null:+d.d;render();break;
 case'editBlock':blockDlg(d.id||'',d.s,d.e);break;
 case'blk':{const l=clone(S.daylog[t]);l.date=t;l.done=l.done||{};if(l.done[d.id])delete l.done[d.id];else l.done[d.id]=true;put('daylog',t,l);break}
 case'sampleDay':{if(!pref('day').wake)put('prefs','day',{...clone(pref('day')),wake:'05:30',sleep:'22:00'});for(const[s,e2,title,area,link]of SAMPLE_DAY)put('routine',nid(),{start:s,end:e2,title,area,link,days:[]});toast('Sample day loaded. Edit any block to make it yours.');break}
 /* study */
 case'quiz':quizDlg();break;
 case'editCourse':courseDlg(d.id||'');break;
 case'selCourse':selCourse=d.id;render();break;
 case'modOpen':if(openMods.has(d.m))openMods.delete(d.m);else openMods.add(d.m);render();break;
 case'modDel':mut('study',selCourse,c=>{for(const l of c.levels||[])l.modules=(l.modules||[]).filter(m=>m.id!==d.m)});break;
 case'lvlDel':mut('study',selCourse,c=>{c.levels.splice(+d.l,1)});break;
 case'addLevel':mut('study',selCourse,c=>{const w=c.word||'year',L=arrP(c,'levels');L.push({id:nid(),name:`${w[0].toUpperCase()+w.slice(1)} ${L.length+1}`,modules:[]})});break;
 case'learn':mut('study',selCourse,c=>{const tp=findTopic(c,d.t);if(tp){tp.learned=t;tp.last=t;tp.rev=0}});toast('Learned. Your first review is tomorrow.');break;
 case'tpDel':mut('study',selCourse,c=>{const m=findMod(c,d.m);if(m)m.topics=(m.topics||[]).filter(x=>x.id!==d.t)});break;
 case'rev':mut('study',d.c,c=>{const tp=findTopic(c,d.t);if(tp){tp.rev=(tp.rev||0)+1;tp.last=t}});break;
 case'studyBlock':{const pl=studyPlan(pref('study').ans||{});const s=pl.tm[1];put('routine',nid(),{title:'Study session',start:s,end:hm(toMin(s)+pl.ses[0]*3+pl.ses[1]*2),area:'learn',link:'study',days:[]});toast('Study block added to your day map');break}
 case'ai':{const k=d.k,q=(document.getElementById('aiq-'+k)?.value||'').trim(),id=k.slice(1);if(k[0]==='c'){if(S.study[id])askAI(k,studyPrompt(id,q),txt=>{if(S.study[id])mut('study',id,o=>{o.ai=txt})})}else if(S.biz[id])askAI(k,bizPrompt(id,q),txt=>{if(S.biz[id])mut('biz',id,o=>{o.ai=txt})});break}
 /* gym */
 case'gymPlace':gymPlace=d.v;render();break;
 case'editPlan':planDlg(d.id||'');break;
 case'addTmpl':{const x=GYM_T.find(g=>g.name===d.n);if(x)put('gymPlans',nid(),{name:x.name,place:x.place,ex:x.ex.map(([n,s,r])=>({n,sets:s,reps:r})),created:new Date().toISOString()});break}
 case'startWO':woDlg(d.id);break;
 case'addSet':{const i=+d.i,box=document.getElementById('sets-'+i);if(!box||!woRow)return;const j=box.children.length;if(j>=30)return;box.insertAdjacentHTML('beforeend',woRow(i,j,d.r,''));break}
 /* business */
 case'editBiz':bizDlg(d.id||'');break;
 case'selBiz':selBiz=d.id;render();break;
 case'best':mut('biz',selBiz,v=>{v.best=v.best||{};v.best[d.i]=!v.best[d.i]});break;
 /* savings */
 case'editPot':potDlg(d.id||'');break;
 case'potTx':txDlg(d.id,+d.s);break;
 /* partner */
 case'ptab':ptab=d.v;render();break;
 case'ideas':mut('prefs','partner',o=>{const a=arrP(o,'ideas'),have=new Set(a.map(x=>x.t));for(const i of IDEAS)if(!have.has(i))a.push({id:nid(),t:i,done:false})});break;
 case'pScore':pScore=+d.v;for(const x of document.querySelectorAll('[data-act=pScore]'))x.setAttribute('aria-pressed',String(x===b));b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');lastClick=null;break;
 case'pCheck':{if(!pScore){toast('Pick how connected you feel');return}const note=($('#p-note')?.value||'').trim();put('partnerLog',nid(),{date:t,ts:Date.now(),kind:'check',score:pScore,text:note});pScore=0;toast('Check-in saved');break}
 /* travel */
 case'editTrip':tripDlg(d.id||'');break;
 case'selTrip':selTrip=d.id;render();break;
 case'pack':mut('trips',selTrip,o=>{const a=arrP(o,'pack'),have=new Set(a.map(x=>x.t));for(const i of PACK)if(!have.has(i))a.push({id:nid(),t:i,done:false})});break;
 }
});
$('#fileIn').addEventListener('change',e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;if(f.size>50*1024*1024){toast('That file is too large');return}const r=new FileReader();r.onload=()=>readBackup(String(r.result||''));r.onerror=()=>toast('Could not read that file');r.readAsText(f)});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.matches('input[type=range][data-area]')){const id=el.dataset.area,v=+el.value;draft[id]=v;const o=document.getElementById('o-'+id);if(o){o.textContent=v;o.classList.remove('nr')}for(const s of document.querySelectorAll('svg.lw'))drawWheel(s);clearTimeout(el._t);const keep={...draft};el._t=setTimeout(()=>{const t=ymd();const c0=clone(S.wheel[t]||{scores:clone(scores())});c0.date=t;c0.scores={...c0.scores,...keep};put('wheel',t,c0)},450)}
 else if(el.id==='refl'){clearTimeout(el._t);el._t=setTimeout(()=>{const t=el.dataset.ci,c=clone(S.checkins[t]);c.date=t;c.note=el.value;put('checkins',t,c)},600)}
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.b){const[c,id,...pp]=el.dataset.b.split('|'),path=pp.join('|');let v=el.value;if(el.dataset.num||el.type==='number')v=Math.max(0,+v||0);else if(el.type==='text'||el.tagName==='TEXTAREA')v=v.trim();if(getP(S[c][id]||{},path)===v)return;mut(c,id,o=>setP(o,path,v));if(el.tagName==='SELECT')el.blur();return}
 const s=clone(S.settings||{});
 if(el.id==='s-name'){s.name=el.value.trim().slice(0,40);putSettings(s)}
 else if(el.id==='s-cur'){s.currency=el.value;el.blur();putSettings(s)}
 else if(el.id==='s-model'){s.model=el.value;el.blur();putSettings(s)}
 else if(el.id==='s-lead'){s.remindLead=+el.value;el.blur();putSettings(s)}
 else if(el.id==='s-remind'||el.id==='s-evening'){const on=el.checked;if(el.id==='s-remind')s.remind=on;else s.remindEvening=on;if(on&&ELN&&s.tray===undefined)s.tray=true;putSettings(s);if(on)askNotifyPermission();if(ELN)ELN.shell({tray:!!s.tray}).catch(()=>{})}
 else if(el.id==='s-tray'){s.tray=el.checked;putSettings(s);ELN?.shell({tray:s.tray}).catch(()=>{})}
 else if(el.id==='s-login'){s.openAtLogin=el.checked;putSettings(s);ELN?.shell({openAtLogin:s.openAtLogin,tray:!!s.tray}).catch(()=>{})}
 else if(el.dataset.ai!==undefined){s.areas=clone(areas());const a=s.areas[+el.dataset.ai];if(!a)return;if(el.dataset.k==='name'){const v=el.value.trim().slice(0,30);if(!v){el.value=a.name;return}a.name=v}else a.color=col(el.value);putSettings(s)}
});
document.addEventListener('submit',e=>{
 const f=e.target;if(f===dform)return;e.preventDefault();
 const fd=new FormData(f),t=ymd(),g=k=>String(fd.get(k)||'').trim();
 if(f.id==='jform'){
  if(jkind==='note'){const text=g('text');if(!text){toast('Write something first');return}document.activeElement?.blur();put('journal',nid(),{date:t,ts:Date.now(),kind:'note',text,area:g('area')})}
  else{const r={wins:g('wins'),lessons:g('lessons'),next:g('next')};if(!r.wins&&!r.lessons&&!r.next){toast('Fill in at least one part');return}document.activeElement?.blur();put('journal',nid(),{date:t,ts:Date.now(),kind:'review',...r})}
  f.reset();toast('Saved to your journal');return}
 const kind=f.dataset.add,fid=f.querySelector('input')?.id;
 const go=fn=>{document.activeElement?.blur?.();fn();refocus(fid)};
 if(kind==='li'){const v=g('t');if(!v)return;const[c,id,...pp]=f.dataset.k.split('|');go(()=>mut(c,id,o=>arrP(o,pp.join('|')).push({id:nid(),t:v,done:false})))}
 else if(kind==='module'){const v=g('t');if(!v)return;go(()=>mut('study',selCourse,c=>{arrP(c,`levels.${f.dataset.l}.modules`).push({id:nid(),name:v,code:g('code'),status:'todo',topics:[]})}))}
 else if(kind==='topic'){const v=g('t');if(!v)return;go(()=>mut('study',selCourse,c=>{const m=findMod(c,f.dataset.m);if(m)arrP(m,'topics').push({id:nid(),t:v,learned:null,rev:0})}))}
 else if(kind==='comp'){const v=g('name');if(!v){toast('Add the competitor name');return}go(()=>mut('biz',selBiz,o=>arrP(o,'comps').push({id:nid(),name:v,str:g('str'),weak:g('weak'),price:g('price')})))}
 else if(kind==='pdate'){const v=g('t'),dt=g('date');if(!v||!isDate(dt)){toast('Add the occasion and its date');return}go(()=>mut('prefs','partner',o=>arrP(o,'dates').push({id:nid(),t:v,date:dt})))}
 else if(kind==='pdatelog'){const w=g('who');if(!w)return;go(()=>put('partnerLog',nid(),{date:t,ts:Date.now(),kind:'date',who:w,score:Math.min(5,Math.max(1,+g('score')||3)),text:g('text')}))}
 else if(kind==='exp'){const v=g('t'),a=Math.abs(+g('amt'));if(!v||!a||!isFinite(a)){toast('Add a label and an amount');return}go(()=>mut('trips',selTrip,o=>arrP(o,'exp').push({id:nid(),t:v,amt:a})))}
 else if(kind==='it'){const v=g('t');if(!v)return;go(()=>mut('trips',selTrip,o=>arrP(o,'it').push({id:nid(),date:g('date'),time:g('time'),t:v})))}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dlg.open)return;if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();flush(true);toast('Saved')}});

/* ---------- reminders ---------- */
let remT=0;
function scheduleReminders(){clearTimeout(remT);remT=setTimeout(syncReminders,800)}
async function askNotifyPermission(){
 if(NATIVE){const LN=plug('LocalNotifications');try{const p=await LN.requestPermissions();if(p.display!=='granted'){toast('Turn on notifications for Compass in your phone settings');return}if(window.Capacitor.getPlatform()==='android'&&LN.checkExactNotificationSetting){const x=await LN.checkExactNotificationSetting();if(x?.exact_alarm&&x.exact_alarm!=='granted')toast('Tip: allow "Alarms and reminders" for Compass so reminders arrive on the minute')}}catch{}scheduleReminders();return}
 if(!ELN&&'Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch{}}
}
async function syncReminders(){
 if(!NATIVE)return;const LN=plug('LocalNotifications');if(!LN)return;
 try{
  const pend=await LN.getPending();if(pend?.notifications?.length)await LN.cancel({notifications:pend.notifications.map(n=>({id:n.id}))});
  const st=S.settings||{};if(!st.remind&&!st.remindEvening)return;
  const perm=await LN.checkPermissions();if(perm.display!=='granted')return;
  const list=[];let id=1000;const lead=+st.remindLead||0;
  if(st.remind)for(const[,b]of Object.entries(S.routine)){let m=toMin(b.start)-lead,shift=0;if(m<0){m+=1440;shift=-1}const title=(lead?`In ${lead} min: `:'')+b.title,body=`${b.start}${b.end?' to '+b.end:''} · ${areaOf(b.area).name}`;const extra={view:b.link||'day'};
   if(!b.days?.length)list.push({id:id++,title,body,schedule:{on:{hour:Math.floor(m/60),minute:m%60},allowWhileIdle:true},extra,smallIcon:'ic_stat_compass',iconColor:'#E3A857'});
   else for(const d of b.days)list.push({id:id++,title,body,schedule:{on:{weekday:((d+shift+7)%7)+1,hour:Math.floor(m/60),minute:m%60},allowWhileIdle:true},extra,smallIcon:'ic_stat_compass',iconColor:'#E3A857'})}
  if(st.remindEvening){const m=((toMin(pref('day').sleep||'22:00')-30)+1440)%1440;list.unshift({id:999,title:'Evening reflection',body:PROMPTS[new Date().getDay()],schedule:{on:{hour:Math.floor(m/60),minute:m%60},allowWhileIdle:true},extra:{view:'today'},smallIcon:'ic_stat_compass',iconColor:'#E3A857'})}
  if(list.length>60){list.length=60;toast('Only the first 60 reminders could be scheduled')}
  if(list.length)await LN.schedule({notifications:list});
 }catch(e){console.warn('reminders',e)}
}
const fired=new Set();
function startTicker(){
 if(NATIVE||IN_CLAUDE)return;
 setInterval(()=>{
  const st=S.settings||{};if(!st.remind&&!st.remindEvening)return;
  const now=new Date(),key=ymd(now),m=now.getHours()*60+now.getMinutes(),lead=+st.remindLead||0;
  const send=(k,title,body)=>{if(fired.has(k))return;fired.add(k);if(ELN)ELN.notify(title,body);else if('Notification' in window&&Notification.permission==='granted'){try{new Notification(title,{body,icon:'icon-180.png'})}catch{}}};
  if(st.remind)for(const[id,b]of Object.entries(S.routine)){const early=toMin(b.start)-lead<0,bday=(now.getDay()+(early?1:0))%7;if(b.days?.length&&!b.days.includes(bday))continue;if(((toMin(b.start)-lead)+1440)%1440===m)send(key+id,(lead?`In ${lead} min: `:'')+b.title,`${b.start}${b.end?' to '+b.end:''} · ${areaOf(b.area).name}`)}
  if(st.remindEvening&&((toMin(pref('day').sleep||'22:00')-30)+1440)%1440===m)send(key+'eve','Evening reflection',PROMPTS[now.getDay()]);
 },20000);
}

/* ---------- native & desktop ---------- */
function nativeInit(){
 if(!NATIVE)return;
 const SB=plug('StatusBar');SB?.setStyle({style:'DARK'}).catch(()=>{});if(window.Capacitor.getPlatform()==='android')SB?.setBackgroundColor({color:'#0e0a07'}).catch(()=>{});
 setTimeout(()=>plug('SplashScreen')?.hide().catch(()=>{}),150);
 const App=plug('App');
 App?.addListener('backButton',()=>{if(dlg.open){dlg.close();return}if(onbActive&&onbStep>0){onbStep--;$('#main').innerHTML=vOnboard();return}if(view!=='today'){location.hash='#today';return}App.minimizeApp?.().catch(()=>App.exitApp())});
 App?.addListener('appStateChange',({isActive})=>{if(isActive)render();else flush()});
 App?.addListener('pause',()=>flush());
 plug('LocalNotifications')?.addListener('localNotificationActionPerformed',a=>{const v=a?.notification?.extra?.view;if(v&&VIEWS[v])location.hash='#'+v});
}
function desktopInit(){
 (async()=>{try{desk=await window.claude.use('desktop');if(desk?.app?.dock){desk.app.dock.setIcon(iconPng()).catch(()=>{});badge()}else if(desk?.install){installState=await desk.install.state().catch(()=>'unavailable');render()}}catch{}})();
}
function iconPng(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const g=x.createRadialGradient(128,98,10,128,128,180);g.addColorStop(0,'#3a2817');g.addColorStop(.55,'#1a120b');g.addColorStop(1,'#0c0806');x.fillStyle=g;x.beginPath();x.roundRect(8,8,240,240,56);x.fill();x.strokeStyle='#f0c066';x.lineWidth=9;x.beginPath();x.arc(128,128,80,0,7);x.stroke();x.fillStyle='#b9772f';x.beginPath();x.moveTo(75,169);x.lineTo(128,92);x.lineTo(181,169);x.fill();x.fillStyle='#f6dd86';x.beginPath();x.moveTo(75,169);x.lineTo(128,92);x.lineTo(118,169);x.fill();x.fillStyle='#fff1c2';x.beginPath();x.moveTo(128,50);x.lineTo(132,64);x.lineTo(146,68);x.lineTo(132,72);x.lineTo(128,86);x.lineTo(124,72);x.lineTo(110,68);x.lineTo(124,64);x.fill();return c.toDataURL('image/png')}
function badge(){if(!desk?.app?.dock)return;const now=new Date(),t=ymd(now);const left=Object.values(S.habits).filter(h=>sched(h,now)&&!h.done?.[t]).length;desk.app.dock.setBadge(left?String(left):'').catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();else render()});
addEventListener('pagehide',()=>flush());
let lastDay=ymd();setInterval(()=>{if(ymd()!==lastDay){lastDay=ymd();render()}else if(view==='today'||view==='day')render()},60000);

/* ---------- navigation ---------- */
const NAV=[['today','Today','home'],['day','Day map','day'],['goals','Goals','goals'],['habits','Habits','habits'],['wheel','Wheel','wheel'],['journal','Journal','journal'],0,['study','Study','study'],['gym','Gym','gym'],['business','Business','business'],['savings','Savings','savings'],['partner','Partner','partner'],['travel','Travel','travel'],0,['setup','Settings','setup']];
$('#savedAt').insertAdjacentHTML('beforebegin',NAV.map(n=>n?`<a href="#${n[0]}"><i>${ic(n[2])}</i>${n[1]}</a>`:'<hr>').join(''));
$('#tabs').innerHTML=[['today','Today','home'],['day','Day map','day'],['goals','Goals','goals'],['habits','Habits','habits'],['modes','All modes','modes']].map(n=>`<a href="#${n[0]}" aria-label="${n[1]}">${ic(n[2])}</a>`).join('');

/* expose a tiny hook for automated tests */
window.__compass={S,get mode(){return mode},flush,render,platform:PLATFORM};
route();enter();
boot().catch(e=>{console.error(e);banner('Compass hit a problem while opening. Your data is safe; please restart the app.')});
})();
