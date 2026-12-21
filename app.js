/* Project data lives in data/projects.json (written by scripts/Code.gs from the Google Form).
   data/projects.js holds the same list so the site also opens straight from a folder (file://). */
const CAT_LABELS={illustration:'Illustration',branding:'Branding',marketing:'Marketing',editorial:'Editorial & Print',motion:'Motion',graphic:'Graphic'};
const BASE_CATS=['illustration','branding','marketing','editorial'];
let cats=[['all','All'],...BASE_CATS.map(c=>[c,CAT_LABELS[c]])];
let projects=[];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// File paths are names inside assets/ (e.g. "hierarchy.jpg", "lego-ad.mp4" or "projects/work-01/cover.jpg").
const safePath=(v,ext)=>{const s=String(v||'').trim();return new RegExp('^[\\w\\-./]+\\.('+ext+')$','i').test(s)&&!s.includes('..')&&!s.startsWith('/')?s:''};
const safeImg=v=>safePath(v,'jpe?g|png|gif|webp|avif|svg');
const safeLink=v=>{try{const u=new URL(String(v||'').trim());return ['https:','http:','mailto:'].includes(u.protocol)?u.href:''}catch{return ''}};
// Vimeo: official hosts and numeric ids only; a private link's hash is kept; no autoplay.
function vimeoEmbed(raw){try{const u=new URL(String(raw||'').trim());if(u.protocol!=='https:'||u.username||u.password||u.port)return '';let m;if(u.hostname==='vimeo.com'||u.hostname==='www.vimeo.com')m=u.pathname.match(/^\/(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);else if(u.hostname==='player.vimeo.com')m=u.pathname.match(/^\/video\/(\d+)\/?$/);if(!m)return '';const h=m[2]||u.searchParams.get('h');if(h&&!/^[a-zA-Z0-9]+$/.test(h))return '';return 'https://player.vimeo.com/video/'+m[1]+(h?'?h='+h:'')}catch{return ''}}
// Every text field is escaped once here, because the templates below build HTML strings.
function normalize(raw){
 const t=k=>esc(String(raw[k]??'').trim());
 const id=String(raw.id||'').trim().replace(/[^\w-]/g,'');
 const gal=(list)=>(Array.isArray(list)?list:[]).map(g=>Array.isArray(g)?g:[g?.src,g?.caption,g?.desc]).map(([src,cap,desc])=>[safeImg(src),esc(cap||''),esc(desc||'')]).filter(g=>g[0]);
 const cat=String(raw.cat||'').trim().toLowerCase();
 return {...raw,id,cat:CAT_LABELS[cat]?cat:'graphic',rawTitle:String(raw.title||'Untitled'),
  title:t('title')||'Untitled',ko:t('ko'),year:t('year'),type:t('type'),status:t('status')||'Original artwork',spec:t('spec'),
  alt:t('alt')||esc(raw.title||''),desc:t('desc'),en:t('en'),idea:t('idea').replace(/\n/g,'<br>'),
  img:safeImg(raw.img),gallery:gal(raw.gallery),seriesGallery:gal(raw.seriesGallery),
  video:safePath(raw.video,'mp4|webm|mov'),   // a video file kept in assets/ (e.g. LEGO Ad)
  tools:(Array.isArray(raw.tools)?raw.tools:[]).map(esc).filter(Boolean),
  links:(Array.isArray(raw.links)?raw.links:[]).map(l=>({label:esc(l?.label||''),url:safeLink(l?.url)})).filter(l=>l.url),
  vimeo:vimeoEmbed(raw.vimeoUrl),videoRatio:['16:9','9:16','1:1'].includes(raw.videoRatio)?raw.videoRatio:'16:9',videoDesc:t('videoDescription')};
}
async function loadProjects(){
 let data;
 try{const r=await fetch('data/projects.json',{cache:'no-cache'});if(!r.ok)throw new Error('HTTP '+r.status);data=await r.json()}
 catch(err){if(Array.isArray(window.PORTFOLIO_PROJECTS))data=window.PORTFOLIO_PROJECTS;else throw err}
 if(!Array.isArray(data))throw new Error('projects.json must be an array');
 projects=data.filter(p=>String(p.visibility||'public').toLowerCase()==='public').map(normalize).filter(p=>p.id);
 const extra=[...new Set(projects.map(p=>p.cat))].filter(c=>!BASE_CATS.includes(c));
 cats=[['all','All'],...BASE_CATS.concat(extra).map(c=>[c,CAT_LABELS[c]])];
}
const main=document.querySelector('main');let mode='grid';let motionPaused=false;let current='home';let lastCat='all';let lightbox=document.querySelector('#lightbox');
const catName=c=>cats.find(x=>x[0]===c)?.[1]||'All';
const mast=()=>'<div class="masthead micro"><span>VISUAL DESIGN ARCHIVE</span><span>SEOUL, KR · 2026</span></div>';
const foot=()=>'<footer class="footer"><div><h2>Keep exploring.<span style="color:var(--pink)"><span class="asterisk-mark" aria-hidden="true"></span></span></h2><p>© 2026 KIM KYUNGWON · Independent portfolio prototype</p></div><a class="textlink" href="#contact">Get in touch</a></footer>';
const mock=p=>p.mock!=='book'&&p.mock!=='memory'?'<div class="placeholder-art"><span>'+p.title+'</span></div>':p.mock==='book'?'<div class="book-art" aria-label="Temporary Helvetica book cover design"><div class="book">On<br>Helvetica.<small>FOR THE TYPEFACE<br>01 — STUDY</small></div><div class="book second">Against<br>Helvetica.<small>CRITICAL PERSPECTIVES<br>02 — STUDY</small></div></div>':'<div class="memory-art" aria-label="Temporary Memory Index receipt illustration"><div class="receipt"><strong>MEMORY<br>INDEX</strong><div class="lines">01 — Teddy bear<br>02 — Earphones<br>03 — Camera<br>04 — A small diary</div>기억도감<br>OBJECTS &amp; STORIES</div></div>';
const visual=p=>p.img?'<img src="assets/'+p.img+'" alt="'+p.alt+'"'+(p.landscape?' width="2048" height="1436"':'')+' loading="lazy">':mock(p);
const getProject=id=>projects.find(p=>p.id===id);
const floating=(p,cls)=>'<a class="float-card '+cls+'" href="#project/'+p.id+'" aria-label="View '+p.title+'"><div class="float-inner"><div class="visual">'+visual(p)+'</div></div></a>';
const indexGrid=()=>'<div class="index-grid" aria-hidden="true"></div>';
// The numbered register and the artwork wall share the same module dimensions.
let gridObserver,gridFrame;
function refreshRegisters(){
 cancelAnimationFrame(gridFrame);
 gridFrame=requestAnimationFrame(()=>{
  main.querySelectorAll('.index-grid').forEach(register=>{
   const wall=register.parentElement, layout=wall.querySelector('.project-grid');
   const styles=getComputedStyle(wall),step=parseFloat(styles.getPropertyValue('--register-row'))||96;
   const cols=6;
   const cards=Array.from(wall.querySelectorAll(layout?'.project-card':'.float-card'));
   if(layout){
    // Wide works (landscape spreads, videos) take the left or right side their place in the order gives them,
    // so inserting a new project never pushes one onto its neighbour.
    const phone=matchMedia('(max-width:680px)').matches;
    cards.forEach((card,i)=>{if(card.classList.contains('wide-card'))card.style.gridColumn=i%2===0?(phone?'1 / span 3':'2 / span 5'):(phone?'4 / span 3':'8 / span 4')});
    let row=1;
    for(let i=0;i<cards.length;i+=2){
     const first=cards[i],second=cards[i+1];
     const h1=Math.ceil((first.offsetHeight+22)/step),h2=second?Math.ceil((second.offsetHeight+22)/step):0;
     first.style.gridRow=row+' / span '+h1;
     if(second)second.style.gridRow=(row+1)+' / span '+h2;
     row+=Math.max(h1,second?h2+1:0)+1;
    }
   }
   const bounds=register.getBoundingClientRect();
   const rows=Math.max(0,Math.floor((bounds.height-10)/step)+1);
   const count=rows*cols;
   if(register.children.length!==count){
    register.innerHTML=Array.from({length:count},(_,i)=>'<span>'+String(i+1).padStart(2,'0')+'</span>').join('');
   }
   // Leave a safety zone around the moving artwork and captions so no digit is ever partially covered.
   const padding=layout?18:25;
   const obstacles=cards.map(card=>card.getBoundingClientRect());
   if(!layout){const star=wall.querySelector('.chromemark');if(star)obstacles.push(star.getBoundingClientRect());}
   Array.from(register.children).forEach(mark=>{
    const m=mark.getBoundingClientRect();
    const covered=obstacles.some(b=>m.left<b.right+padding&&m.right>b.left-padding&&m.top<b.bottom+padding&&m.bottom>b.top-padding);
    mark.style.visibility=covered?'hidden':'visible';
   });
  });
 });
}
function observeRegisters(){
 gridObserver?.disconnect();
 gridObserver=new ResizeObserver(refreshRegisters);
 main.querySelectorAll('.archive-wall:has(.index-grid),.collage,.archive-wall .project-card,.collage .float-card').forEach(el=>gridObserver.observe(el));
 refreshRegisters();
}
const motionButton=()=>'<button class="motion-control" data-motion aria-pressed="'+motionPaused+'">'+(motionPaused?'Resume motion':'Pause motion')+'</button>';
function archive(cat='all',home=false){
const list=projects.filter(p=>cat==='all'||p.cat===cat);
const filters=cats.map(([id,label])=>'<a href="#works'+(id==='all'?'':'/'+id)+'" class="'+(id===cat?'active':'')+'" '+(id===cat?'aria-current="page"':'')+'>'+label+' <small>'+String(projects.filter(p=>id==='all'||p.cat===id).length).padStart(2,'0')+'</small></a>').join('');
return '<section class="'+(home?'archive-section':'page-intro')+'" id="archive"><div class="section-top"><h2 class="heading">'+(cat==='all'?'Selected <em>works.</em>':catName(cat).replace(' & ',' &amp; ')+'<em>.</em>')+'</h2></div><div class="toolbar"><nav class="filters" aria-label="Filter projects">'+filters+'</nav><div class="view-toggle" aria-label="Display mode"><button data-mode="grid" aria-pressed="'+(mode==='grid')+'" class="'+(mode==='grid'?'active':'')+'">▦ Grid</button><button data-mode="list" aria-pressed="'+(mode==='list')+'" class="'+(mode==='list'?'active':'')+'">☰ List</button>'+((mode==='grid'||home)?motionButton():'')+'</div></div><div class="resultline">'+list.length+' PROJECTS'+(list.some(p=>p.status!=='Original artwork'&&!p.completed)?' / 일부 작품은 임시 이미지 또는 제작 시안입니다.':'')+'</div>'+(list.length?'':'<p class="empty-archive">아직 등록된 작업물이 없습니다.</p>')+'<div class="archive-wall">'+(mode==='grid'&&list.length?indexGrid():'')+'<div class="project-grid '+mode+' '+(cat==='illustration'?'illustration-grid':'')+'">'+list.map(p=>'<a href="#project/'+p.id+'" class="project-card '+p.id+(p.cat==='illustration'?' original-illustration':'')+(p.landscape||p.video?' wide-card':'')+'"><div class="visual">'+visual(p)+'<span class="hover-label">VIEW</span></div><div class="card-info"><h3>'+p.title+'</h3><div class="card-meta-row"><div class="project-meta">'+catName(p.cat)+(p.type&&p.type!==catName(p.cat)?' / '+p.type:'')+'</div><span class="year">'+p.year+'</span></div>'+(p.status==='Original artwork'?'':'<span class="status">'+p.status+'</span>')+'</div></a>').join('')+'</div></div></section>';
}
function featured(){
 // Landing collage: pink-graded copies of four works. A missing or private work is replaced by another project with an image.
 const with_=(id,img,alt)=>{const p=getProject(id);return p&&{...p,img,...(alt?{alt}:{})}};
 const pick=[with_('hierarchy','home-hierarchy-pink.jpg'),with_('lyrics-collection','home-lyrics-pink.jpg','분홍색 곡선 펜스와 하트의 가사집 표지 일러스트'),with_('oav','home-oav-pink.jpg'),with_('act-ii','home-act-ii-pink.jpg')];
 const spare=projects.filter(p=>p.img&&!pick.some(x=>x&&x.id===p.id));
 return pick.map(p=>p||spare.shift()).filter(Boolean);
}
function home(){const f=featured();return mast()+'<section class="hero"><h1 class="hero-title">A COLLECTION<span>OF EXPERIMENTS.</span></h1><div class="hero-sub"><div class="micro">ILLUSTRATION<br>BRANDING · MARKETING<br>EDITORIAL & PRINT</div></div><div class="collage">'+indexGrid()+'<span class="chromemark" aria-hidden="true"><span class="asterisk-mark" aria-hidden="true"></span></span>'+['float-a','float-b','float-c','float-d'].map((c,i)=>f[i]?floating(f[i],c):'').join('')+'</div><div class="hero-footer"><a class="solid" href="#works">Explore all works</a></div></section>'+archive('all',true)+foot()}
function seriesLinks(p){
if(!p.series&&p.id!=='our-town')return '';
const acts=projects.filter(x=>x.series==='our-town');
return '<section class="series-section"><div class="series-heading"><h2>Our Town — the three acts.</h2><span class="micro">ILLUSTRATION SERIES / 2026</span></div><div class="series-grid">'+acts.map(x=>'<a class="series-item '+(x.id===p.id?'current':'')+'" href="#project/'+x.id+'" '+(x.id===p.id?'aria-current="page"':'')+'><img src="assets/'+x.img+'" alt="'+x.alt+'" loading="lazy"><span>'+x.title+'</span></a>').join('')+'</div></section>';
}
function editorialGallery(p){
 const image=(src,cap)=>'<button class="image-button" data-image="'+src+'" data-caption="'+cap+'" aria-label="Enlarge '+cap+'"><img src="assets/'+src+'" alt="'+cap+'" loading="lazy"></button>';
 return '<div class="gallery lyrics-gallery"><div class="lyrics-spreads">'+p.gallery.slice(0,2).map(([src,cap])=>'<figure>'+image(src,cap)+'<figcaption>'+cap+'</figcaption></figure>').join('')+'</div><div class="lyrics-pages">'+p.gallery.slice(2).map(([src,cap,desc])=>'<figure class="lyrics-page">'+image(src,cap)+'<figcaption><h3>'+cap+'</h3><p>'+desc+'</p></figcaption></figure>').join('')+'</div></div>';
}
function printGridGallery(p){
 const image=(src,cap)=>'<button class="image-button" data-image="'+src+'" data-caption="'+cap+'" aria-label="Enlarge '+cap+'"><img src="assets/'+src+'" alt="'+cap+'" loading="lazy" width="1800" height="'+(p.freeGrid?1350:1131)+'"></button>';
 const other=getProject(p.id==='helvetica'?'break-the-grid':'helvetica');
 return '<div class="gallery print-grid'+(p.freeGrid?' print-grid-free':'')+'">'+p.gallery.map(([src,cap])=>'<figure>'+image(src,cap)+'</figure>').join('')+'</div>'+(p.seriesGallery?.length?'<section class="print-series"><h2>Helvetica Research Series</h2><p>ON HELVETICA · BREAK THE GRID!</p>'+p.seriesGallery.map(([src,cap])=>'<figure>'+image(src,cap)+'</figure>').join('')+(other?'<a class="print-related" href="#project/'+other.id+'"><img src="assets/'+other.img+'" alt="" loading="lazy"><span><small>RELATED BOOK / 2025</small>'+other.title+'</span></a>':'')+'</section>':'');
}
function detail(p){
 const i=projects.indexOf(p),prev=projects[(i+projects.length-1)%projects.length],next=projects[(i+1)%projects.length];
 const isIllustration=p.cat==='illustration';
 const head='<header class="detail-head"><h1 class="detail-title">'+p.title.replace(/\.$/,'')+(p.title.endsWith('!')?'':'<span style="color:var(--pink)">.</span>')+'</h1><p class="detail-korean">'+p.ko+'</p></header>';
 const info='<div class="detail-info"><dl><dt>Discipline</dt><dd>'+(p.type||catName(p.cat))+'</dd><dt>Year</dt><dd>'+p.year+'</dd>'+(p.spec?'<dt>Format</dt><dd>'+p.spec+'</dd>':'')+(p.tools.length?'<dt>Tools</dt><dd>'+p.tools.join(' / ')+'</dd>':'')+(p.links.length?'<dt>Links</dt><dd>'+p.links.map(l=>'<a class="textlink" href="'+esc(l.url)+'" target="_blank" rel="noopener">'+(l.label||'Link')+' ↗</a>').join('<br>')+'</dd>':'')+(p.status==='Original artwork'?'':'<dt>'+(p.award?'Recognition':'Material status')+'</dt><dd>'+p.status+'</dd>')+'</dl><div><h3>Project overview</h3><p>'+p.desc+'</p>'+(p.en?'<p class="detail-en" lang="en">'+p.en+'</p>':'')+'</div></div>';
 const gallery=p.video?'<figure class="project-video"><video controls playsinline preload="metadata" poster="assets/'+p.img+'" aria-label="'+p.title+'"><source src="assets/'+p.video+'" type="video/mp4"><a href="assets/'+p.video+'">Download video</a></video></figure>':p.printGrid?printGridGallery(p):p.editorialPages?editorialGallery(p):'<div class="gallery '+(isIllustration?(p.landscape?'landscape-gallery':'portrait-gallery'):p.deck?'presentation-gallery'+(p.id==='oav'?' oav-paired-gallery':''):'')+'">'+(p.gallery.length?p.gallery.map(([src,cap],idx)=>{
 if(p.deck&&idx===0&&!p.keepDeckFirst)return '';
 const label=isIllustration?p.title:cap;
 return (!p.deck&&p.sections?.[idx]?'<h2 class="gallery-section-title">'+p.sections[idx]+'</h2>':'')+'<figure><button class="image-button" data-image="'+src+'" data-caption="'+label+'" aria-label="Enlarge '+label+'"><img src="assets/'+src+'" alt="'+(isIllustration?p.alt:cap)+'"'+(p.deck?' loading="lazy" width="1920" height="1080"':'')+'></button>'+(isIllustration||p.deck?'':'<figcaption>'+cap+' · Click to enlarge</figcaption>')+'</figure>';
 }).join(''):(p.vimeo?'':'<figure><div class="mock-visual">'+mock(p)+'</div><figcaption>Prototype cover / 임시 이미지 — 실제 작품 사진 아님</figcaption></figure>'))+'</div>';
 const videoBlock=p.vimeo?'<section class="video-block"><div class="video-frame ratio-'+p.videoRatio.replace(':','x')+'" style="aspect-ratio:'+p.videoRatio.replace(':',' / ')+'"><iframe src="'+esc(p.vimeo)+'" title="'+p.title+' — video" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>'+(p.videoDesc?'<p class="video-desc">'+p.videoDesc+'</p>':'')+'</section>':'';
 const projectCover=(p.deck||p.editorialPages||p.printGrid)?'<figure class="cake-cover-detail"><button class="image-button" data-image="'+p.img+'" data-caption="'+p.title+' — Key visual" aria-label="Enlarge key visual"><img src="assets/'+p.img+'" alt="'+p.alt+'"></button></figure>':'';
 const concept='<div class="detail-note"><h2>Concept & process.</h2><p>'+p.idea+'</p></div>';
 return mast()+'<div class="back-row"><a class="textlink" href="#works'+(lastCat==='all'?'':'/'+lastCat)+'">All projects</a><span class="micro">'+catName(p.cat)+' / '+p.year+'</span></div><article class="'+(isIllustration?'illustration-detail'+(p.landscape?' landscape-detail':''):'standard-detail')+'">'+(isIllustration?'<div class="detail-spread">'+head+gallery+info+'</div>'+videoBlock:head+projectCover+videoBlock+info+((p.deck||p.editorialPages||p.printGrid)?concept:'')+gallery)+((p.deck||p.editorialPages||p.printGrid)?'':concept)+seriesLinks(p)+'<nav class="project-nav" aria-label="Project navigation"><a href="#project/'+prev.id+'"><small>PREVIOUS PROJECT</small>'+prev.title+'</a><a href="#works" aria-label="All works">▦</a><a href="#project/'+next.id+'"><small>NEXT PROJECT</small>'+next.title+'</a></nav></article>'+foot();
}
const CONTACT={email:'kkwlove1139@gmail.com',instagram:'https://www.instagram.com/kynklm/',github:'https://github.com/kimkyungwon111'};
const contactBox=(title,text)=>'<div class="contact-box">'+(title?'<h2>'+title+'</h2>':'')+'<p>'+text+'</p><p class="contact-links"><a class="textlink" href="mailto:'+CONTACT.email+'">'+CONTACT.email+'</a><br><a class="textlink" href="'+CONTACT.instagram+'" target="_blank" rel="noopener">Instagram @kynklm ↗</a><br><a class="textlink" href="'+CONTACT.github+'" target="_blank" rel="noopener">GitHub ↗</a></p><a class="solid" href="mailto:'+CONTACT.email+'">Send an email</a></div>';
function about(){return mast()+'<div class="page-intro"><h1 class="heading">About <em>me.</em></h1></div><div class="about-grid"><div class="about-art" aria-label="Abstract KW logotype"><span>KW.</span></div><div><h2>Kim Kyungwon<br>김경원</h2><p>Visual design student, exploring the intersection of design, storytelling and visual culture.</p><p>가천대학교 시각디자인학과. 일러스트레이션, 브랜드 아이덴티티, 마케팅, 편집 디자인의 경계를 오가며 다양한 시각적 표현을 탐구합니다.</p><a href="#works" class="solid">View my work</a></div></div>'+contactBox('Contact','새로운 프로젝트에 관한 연락 및 문의를 환영합니다.')+''+foot()}
function contact(){return mast()+'<div class="page-intro"><h1 class="heading">Let’s <em>talk.</em></h1></div>'+contactBox('','Collaborations, questions, and creative conversations.')+''+foot()}
function setBrowse(open){document.querySelector('#browsePanel').hidden=!open;for(const id of ['#browse','#mobileBrowse'])document.querySelector(id).setAttribute('aria-expanded',String(open))}
function closeBrowse(){setBrowse(false)}
function toggleBrowse(){setBrowse(document.querySelector('#browsePanel').hidden)}
// Track only entries visited inside this portfolio, so Back never exits the site.
const navInitial=history.state?.kwPortfolio;
const navSession=navInitial?.session||String(Date.now())+'-'+Math.random().toString(36).slice(2);
const navStorage='kw-portfolio-max-'+navSession;
let navIndex=navInitial?.index??0,navMax=navIndex;
try{navMax=Math.max(navIndex,Number(sessionStorage.getItem(navStorage)||0))}catch{}
function saveNavPosition(){history.replaceState({...history.state,kwPortfolio:{session:navSession,index:navIndex}},'');try{sessionStorage.setItem(navStorage,String(navMax))}catch{}}
function syncNavButtons(){document.querySelector('#mobileBack').disabled=navIndex<=0;document.querySelector('#mobileForward').disabled=navIndex>=navMax}
function updateNavHistory(){const mark=history.state?.kwPortfolio;if(mark?.session===navSession){navIndex=mark.index}else{navIndex++;navMax=navIndex;saveNavPosition()}syncNavButtons()}
saveNavPosition();syncNavButtons();
document.querySelector('#mobileBack').addEventListener('click',()=>{if(navIndex>0){closeBrowse();history.back()}});
document.querySelector('#mobileForward').addEventListener('click',()=>{if(navIndex<navMax){closeBrowse();history.forward()}});
function render(scroll=true){
let [page='home',param]=location.hash.slice(1).split('/'); if(!['home','works','project','about','contact'].includes(page))page='home';current=page;
if(page==='works'){lastCat=cats.some(c=>c[0]===param)?param:'all';main.innerHTML=mast()+archive(lastCat)+foot()}else if(page==='project'){const p=projects.find(p=>p.id===param); main.innerHTML=p?detail(p):mast()+archive();}else if(page==='about')main.innerHTML=about();else if(page==='contact')main.innerHTML=contact();else main.innerHTML=home();
document.querySelectorAll('.sidebar nav a,.dock a,.browse-panel a').forEach(a=>{const target=a.getAttribute('href');const active=target===location.hash||(page==='home'&&target==='#home')||((page==='works'||page==='project')&&target==='#works');a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
document.title=(page==='project'?projects.find(p=>p.id===param)?.rawTitle+' — ':page==='works'?'Works — ':page==='about'?'About — ':page==='contact'?'Contact — ':'')+'KIM KYUNGWON';
main.classList.toggle('motion-paused',motionPaused);observeRegisters();closeBrowse();if(lightbox.open)lightbox.close();if(scroll)window.scrollTo({top:0,behavior:'instant'});updateProgress();
}
document.addEventListener('click',e=>{if(e.target.closest('.skip')){e.preventDefault();main.focus();main.scrollIntoView();return}let motion=e.target.closest('[data-motion]');if(motion){motionPaused=!motionPaused;main.classList.toggle('motion-paused',motionPaused);main.querySelectorAll('[data-motion]').forEach(btn=>{btn.setAttribute('aria-pressed',String(motionPaused));btn.textContent=motionPaused?'Resume motion':'Pause motion'})}let b=e.target.closest('[data-mode]');if(b){mode=b.dataset.mode;const y=window.scrollY;render(false);window.scrollTo(0,y)}let im=e.target.closest('[data-image]');if(im){document.querySelector('#lightImage').src='assets/'+im.dataset.image;document.querySelector('#lightImage').alt=im.dataset.caption;document.querySelector('#lightCaption').textContent=im.dataset.caption;lightbox.showModal()}if(e.target.closest('#browsePanel a')||!e.target.closest('#browsePanel,#browse,#mobileBrowse'))closeBrowse()});
document.querySelector('#browse').addEventListener('click',toggleBrowse);
document.querySelector('#mobileBrowse').addEventListener('click',toggleBrowse);
document.querySelector('#closeBrowse').addEventListener('click',closeBrowse);
document.querySelector('#top').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));document.querySelector('#closeLight').addEventListener('click',()=>lightbox.close());lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeBrowse()});
function updateProgress(){const max=document.documentElement.scrollHeight-window.innerHeight;document.querySelector('#progress').style.width=(max>0?Math.min(100,window.scrollY/max*100):0)+'%';document.querySelector('#top').classList.toggle('show',window.scrollY>300)}
window.addEventListener('scroll',updateProgress,{passive:true});window.addEventListener('resize',updateProgress);window.addEventListener('resize',refreshRegisters);window.addEventListener('hashchange',()=>{updateNavHistory();render()});
// Render (and play the opening film) only once the project data has loaded.
loadProjects().then(()=>{render();startEntryIntro()}).catch(err=>{console.error('Could not load projects:',err);main.innerHTML=mast()+'<p class="empty-archive">작품 정보를 불러오지 못했어요. data/projects.json 파일을 확인해 주세요.</p>'});


// The opening film lives inside the Home collage, never over the navigation or title.
function startEntryIntro(){
 const collage=main.querySelector('.hero .collage');
 if(current!=='home'||!collage||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const overlay=document.createElement('div');
 overlay.className='entry-intro';
 overlay.innerHTML='<video muted playsinline preload="none" aria-label="Pink laboratory glassware opening film"></video><button type="button" class="intro-skip">Skip intro</button>';
 const video=overlay.querySelector('video'),skip=overlay.querySelector('button');
 const artworks=collage.querySelectorAll('.float-card');
 collage.classList.add('intro-playing');
 artworks.forEach(a=>a.inert=true);
 collage.append(overlay);
 let finishing=false,loadTimer,hardTimer;
 function finish(){
  if(finishing)return;finishing=true;
  clearTimeout(loadTimer);clearTimeout(hardTimer);video.pause();
  overlay.classList.add('intro-fade');
  setTimeout(()=>{
   overlay.remove();video.removeAttribute('src');video.load();
   document.removeEventListener('keydown',onKey);window.removeEventListener('hashchange',finish);
   if(collage.isConnected){
    collage.classList.remove('intro-playing');artworks.forEach(a=>a.inert=false);
    collage.classList.add('intro-reveal');setTimeout(()=>collage.classList.remove('intro-reveal'),1450);
   }
  },420);
 }
 function onKey(e){if(e.key==='Escape')finish()}
 skip.addEventListener('click',finish,{once:true});
 document.addEventListener('keydown',onKey);
 window.addEventListener('hashchange',finish,{once:true});
 video.addEventListener('ended',finish,{once:true});
 video.addEventListener('error',finish,{once:true});
 video.addEventListener('playing',()=>clearTimeout(loadTimer),{once:true});
 video.muted=true;video.src='assets/portfolio-intro.mp4';
 loadTimer=setTimeout(finish,3500);hardTimer=setTimeout(finish,11000);
 video.play().catch(finish);
}
