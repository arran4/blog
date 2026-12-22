(() => {
"use strict";
const q=(s,r=document)=>r.querySelector(s), all=(s,r=document)=>Array.from(r.querySelectorAll(s));
const load=(key,fallback)=>{try{return localStorage.getItem(key)||fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
const article=q("[data-article]"), prose=q("[data-prose]");
if(article){
  const widths=["adaptive","narrow","wide","full"],alignments=["left","center"];
  const widthButtons=all("[data-reading-width]"),alignButtons=all("[data-reading-align]");
  function reading(width,align,persist=false){
    width=widths.includes(width)?width:"adaptive";align=alignments.includes(align)?align:"left";
    article.dataset.width=width;article.dataset.align=align;
    widthButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.readingWidth===width)));
    alignButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.readingAlign===align)));
    if(persist){save("a4-blog-width",width);save("a4-blog-align",align)}
  }
  reading(load("a4-blog-width","adaptive"),load("a4-blog-align","left"));
  widthButtons.forEach(b=>b.addEventListener("click",()=>reading(b.dataset.readingWidth,article.dataset.align,true)));
  alignButtons.forEach(b=>b.addEventListener("click",()=>reading(article.dataset.width,b.dataset.readingAlign,true)));
  all("[data-reading-controls]").forEach(group=>group.hidden=false);
  const toc=q("[data-toc]");
  if(toc&&prose){
    const details=q("[data-toc-details]",toc), summary=q("summary",details);
    const controls=q("[data-toc-controls]"), button=q("[data-toc-toggle]");
    const wide=window.matchMedia("(min-width: 1450px)");
    const key="a4-blog-toc-sidebar";
    let sidebarVisible=load(key,"on")!=="off";
    let inlineOpen=false,previousSidebar=null;
    function update(){
      // Measure the article without a sidebar so eligibility cannot oscillate
      // when showing or hiding the column changes the wrapping.
      const sidebar=wide.matches;
      if(sidebar)toc.hidden=true;
      const eligible=prose.scrollHeight>innerHeight*1.15&&all("h2,h3,h4,h5,h6",prose).length>=3;
      toc.toggleAttribute("data-sidebar",sidebar);
      // Prevent the desktop heading from behaving as a second, conflicting
      // toggle. Keep native disclosure for the inline version.
      summary.tabIndex=sidebar?-1:0;
      if(previousSidebar!==sidebar){
        if(previousSidebar===false)inlineOpen=details.open;
        details.open=sidebar||inlineOpen;
        previousSidebar=sidebar;
      }
      toc.hidden=!eligible||(sidebar&&!sidebarVisible);
      controls.hidden=!eligible||!sidebar;
      button.setAttribute("aria-pressed",String(sidebarVisible));
    }
    summary.addEventListener("click",event=>{if(wide.matches)event.preventDefault()});
    button.addEventListener("click",()=>{
      sidebarVisible=!sidebarVisible;
      save(key,sidebarVisible?"on":"off");
      update();
    });
    wide.addEventListener("change",update);
    window.addEventListener("resize",update);
    window.addEventListener("load",update);
    window.addEventListener("storage",event=>{
      if(event.key===key||event.key===null){sidebarVisible=load(key,"on")!=="off";update()}
    });
    if("ResizeObserver" in window)new ResizeObserver(update).observe(prose);
    update();
  }
}
const list=q("#topic-list");
if(list){
  const input=q("#topic-search"),order=q("#topic-order"),items=all("[data-topic]",list),status=q("#topic-count");
  function filter(){const terms=input.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);const ordered=[...items].sort((a,b)=>order.value==="count"?Number(b.dataset.count)-Number(a.dataset.count)||a.dataset.topic.localeCompare(b.dataset.topic):a.dataset.topic.localeCompare(b.dataset.topic));let shown=0;ordered.forEach(item=>{item.hidden=!terms.every(term=>item.dataset.topic.toLocaleLowerCase().includes(term));if(!item.hidden)shown++;list.append(item)});status.textContent=shown+" of "+items.length}
  input.addEventListener("input",filter);order.addEventListener("change",filter);q(".topic-controls").hidden=false;filter();
}
if(!prose)return;
const dialog=q("#media-viewer"),shell=q(".viewer-shell",dialog),stage=q(".viewer-stage",dialog),image=q("img",stage);
const content=q("#content-viewer"),contentShell=q(".viewer-shell",content),contentStage=q(".content-stage",content);
const canonical=value=>{try{const u=new URL(value,document.baseURI);u.hash="";u.search="";return u.href}catch{return ""}};
const suffix=url=>{try{return new URL(url).pathname.match(/\.([^.\/]+)$/)?.[1]?.toLowerCase()||""}catch{return ""}};
const stem=url=>url.replace(/\.[^./]+$/,"");
const resourceLinks=all("a[data-resource]",q("#article-resources").content).map(a=>canonical(a.href));
const sourceFor=(url,ext)=>resourceLinks.find(r=>suffix(r)===ext&&stem(r)===stem(canonical(url)));
const images=all("img",prose).map(el=>{
  const inline=el.currentSrc||el.src,anchor=el.closest("a[href]"),link=anchor?canonical(anchor.href):"";
  const originalSrc=el.dataset.originalSrc?canonical(el.dataset.originalSrc):inline;
  const linkedImage=/^(svg|png|jpe?g|gif|webp|avif|bmp)$/.test(suffix(link))?link:"";
  const svg=el.dataset.svgSrc?canonical(el.dataset.svgSrc):suffix(linkedImage)==="svg"?linkedImage:suffix(inline)==="svg"?inline:sourceFor(inline,"svg");
  const d2=el.dataset.d2Src?canonical(el.dataset.d2Src):sourceFor(svg||inline,"d2")||sourceFor(inline,"d2");
  const preview=el.dataset.rasterSrc?canonical(el.dataset.rasterSrc):suffix(originalSrc)==="png"?originalSrc:suffix(linkedImage)==="png"?linkedImage:sourceFor(svg||inline,"png");
  return {el,inline,svg,d2,preview,original:linkedImage||originalSrc,display:svg||linkedImage||inline,anchor,linkedImage};
});
let index=-1,scale=1,x=0,y=0,rotation=0,fitMode=true,trigger=null,loadID=0;
const pointers=new Map();
let gesture=null;
let format="svg";
const formatGroup=q("[data-image-formats]",dialog),formatButtons=all("[data-format]",dialog);
const backgrounds=["dark","light","checkerboard"];let bg=load("a4-blog-image-background","dark");if(!backgrounds.includes(bg))bg="dark";
function status(){const item=images[index];if(!item)return;q("[data-media-status]",dialog).textContent=(index+1)+" / "+images.length+" · "+Math.round(scale*100)+"% · "+(image.naturalWidth||"–")+" × "+(image.naturalHeight||"–")+" · "+(suffix(image.src).toUpperCase()||"Image")+" · "+bg+" · "+(item.el.alt||"")}
function transform(){image.style.transform="translate("+x+"px,"+y+"px) rotate("+rotation+"deg) scale("+scale+")";status()}
function reset(fit=true){fitMode=fit;x=y=0;rotation=0;scale=fit?Math.min(1,stage.clientWidth/(image.naturalWidth||1),stage.clientHeight/(image.naturalHeight||1)):1;transform()}
function zoom(factor,px=0,py=0){const next=Math.min(32,Math.max(.01,scale*factor));const ratio=next/scale;x=px-(px-x)*ratio;y=py-(py-y)*ratio;scale=next;fitMode=false;transform()}
function setBackground(){stage.dataset.background=bg;save("a4-blog-image-background",bg);status()}
function showLink(sel,url){const a=q(sel,dialog);a.hidden=!url;if(url)a.href=url;else a.removeAttribute("href")}
function updateFormatControls(item,url){
  format=suffix(url)==="png"?"png":"svg";
  formatGroup.hidden=!(item.svg&&item.preview);
  formatButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.format===format)));
  showLink("[data-download]",url);
  // Keep the raster download available while examining the vector.
  showLink("[data-preview-download]",item.preview&&canonical(url)!==canonical(item.preview)?item.preview:"");
}
function loadImage(item,url,{preserve=false,fallback=true}={}){
  const id=++loadID;
  const oldWidth=image.naturalWidth||1,oldScale=scale,oldFit=fitMode;
  image.alt=item.el.alt||"";
  updateFormatControls(item,url);
  image.onload=()=>{
    if(id!==loadID)return;
    if(preserve&&!oldFit){
      // Maintain approximately the same displayed width and viewport position.
      scale=Math.min(32,Math.max(.01,oldScale*oldWidth/(image.naturalWidth||1)));
      transform();
    }else if(preserve){
      const sideways=rotation%180!==0;
      scale=Math.min(1,stage.clientWidth/((sideways?image.naturalHeight:image.naturalWidth)||1),stage.clientHeight/((sideways?image.naturalWidth:image.naturalHeight)||1));
      transform();
    }else reset(true);
  };
  image.onerror=()=>{
    if(id!==loadID)return;
    const alternate=url===item.svg?item.preview:item.svg;
    if(fallback&&alternate&&canonical(alternate)!==canonical(url)){
      loadImage(item,alternate,{preserve,fallback:false});return;
    }
    q("[data-media-status]",dialog).textContent="Unable to load image. Open the original link.";
  };
  image.src=url;
}
function selectFormat(value){
  const item=images[index];if(!item||!item.svg||!item.preview)return;
  const url=value==="png"?item.preview:item.svg;
  if(canonical(image.src)!==canonical(url))loadImage(item,url,{preserve:true});
}
formatButtons.forEach(button=>button.addEventListener("click",()=>selectFormat(button.dataset.format)));
function show(i){
  index=(i+images.length)%images.length;const item=images[index];
  showLink("[data-original]",item.original);
  showLink("[data-svg]",item.svg);showLink("[data-d2]",item.d2);
  q("[data-action=prev]",dialog).disabled=images.length<2;q("[data-action=next]",dialog).disabled=images.length<2;
  q("#viewer-title").textContent=item.el.alt||decodeURIComponent(new URL(item.inline).pathname.split("/").pop());
  reset(true);loadImage(item,item.display);setBackground();
}
function open(i,element){if(!dialog.open){trigger=element;dialog.showModal()}show(i);stage.focus()}
images.forEach((item,i)=>{
  item.el.dataset.viewable="";
  if(item.anchor&&item.linkedImage){item.anchor.addEventListener("click",e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();open(i,item.anchor)})}
  else if(item.anchor){const b=document.createElement("button");b.type="button";b.className="image-open";b.textContent="View image";item.anchor.after(b);b.addEventListener("click",()=>open(i,b))}
  else{item.el.tabIndex=0;item.el.setAttribute("role","button");item.el.setAttribute("aria-label","View image: "+(item.el.alt||"image"));item.el.addEventListener("click",()=>open(i,item.el));item.el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open(i,item.el)}})}
});
async function fullscreen(el){try{if(document.fullscreenElement===el)await document.exitFullscreen();else if(el.requestFullscreen)await el.requestFullscreen()}catch{/* window-filling dialog remains available */}}
async function close(d){if(document.fullscreenElement&&d.contains(document.fullscreenElement)){try{await document.exitFullscreen()}catch{}}d.close()}
function act(action){switch(action){case"prev":show(index-1);break;case"next":show(index+1);break;case"in":zoom(1.25);break;case"out":zoom(.8);break;case"fit":reset(true);break;case"actual":reset(false);break;case"rotate":rotation=(rotation+90)%360;fitMode=false;transform();break;case"format":selectFormat(format==="svg"?"png":"svg");break;case"background":bg=backgrounds[(backgrounds.indexOf(bg)+1)%backgrounds.length];setBackground();break;case"fullscreen":fullscreen(shell);break;case"close":close(dialog);break}}
all("[data-action]",dialog).forEach(b=>b.addEventListener("click",()=>act(b.dataset.action)));
stage.addEventListener("wheel",e=>{e.preventDefault();const r=stage.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)},{passive:false});
function measure(){const p=[...pointers.values()];if(!p.length)return null;if(p.length===1)return {x:p[0].x,y:p[0].y,d:0};return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}}
stage.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0)return;stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});gesture=measure()});
stage.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const now=measure();if(gesture&&now){x+=now.x-gesture.x;y+=now.y-gesture.y;fitMode=false;if(now.d&&gesture.d){const r=stage.getBoundingClientRect();zoom(now.d/gesture.d,now.x-r.left-r.width/2,now.y-r.top-r.height/2)}else transform()}gesture=now});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(ev,e=>{pointers.delete(e.pointerId);gesture=measure()});
dialog.addEventListener("keydown",e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;let a=({"+":"in","=":"in","-":"out",f:"fit","0":"actual",r:"rotate",b:"background",v:"format"})[e.key.toLowerCase()];if(e.shiftKey&&e.key==="ArrowLeft")a="prev";if(e.shiftKey&&e.key==="ArrowRight")a="next";if(a){e.preventDefault();act(a);return}if(e.key.startsWith("Arrow")&&!e.shiftKey){e.preventDefault();const delta=40;if(e.key==="ArrowLeft")x+=delta;if(e.key==="ArrowRight")x-=delta;if(e.key==="ArrowUp")y+=delta;if(e.key==="ArrowDown")y-=delta;fitMode=false;transform()}});
dialog.addEventListener("cancel",e=>{e.preventDefault();close(dialog)});
dialog.addEventListener("close",()=>{++loadID;pointers.clear();gesture=null;image.removeAttribute("src");trigger?.focus();trigger=null});
window.addEventListener("resize",()=>{if(dialog.open&&fitMode)reset(true)});
let contentTrigger=null,currentCode="";
function makeButton(label,action){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",action);return b}
function cleanCode(el){const copy=el.cloneNode(true);all(".ln,.lnt,.lntd:first-child:has(.lnt)",copy).forEach(n=>n.remove());const lines=all(".cl",copy);if(lines.length)return lines.map(n=>n.textContent.endsWith("\n")?n.textContent:n.textContent+"\n").join("");return (q("code",copy)||copy).textContent}
async function copyText(text,b){try{await navigator.clipboard.writeText(text);b.textContent="Copied";setTimeout(()=>b.textContent="Copy",1200)}catch{b.textContent="Select text to copy"}}
function expand(el,type,button,wrapped){contentTrigger=button;currentCode=type==="code"?cleanCode(el):"";contentStage.replaceChildren(el.cloneNode(true));contentStage.classList.toggle("wrap-lines",wrapped);q("[data-content-wrap]",content).setAttribute("aria-pressed",String(wrapped));q("[data-content-copy]",content).hidden=type!=="code";q("#content-title").textContent=type==="code"?"Code":"Table";content.showModal();contentStage.focus()}
q("[data-content-wrap]",content).addEventListener("click",e=>{const wrapped=contentStage.classList.toggle("wrap-lines");e.currentTarget.setAttribute("aria-pressed",String(wrapped))});
q("[data-content-copy]",content).addEventListener("click",e=>copyText(currentCode,e.currentTarget));
q("[data-content-fullscreen]",content).addEventListener("click",()=>fullscreen(contentShell));
q("[data-content-close]",content).addEventListener("click",()=>close(content));content.addEventListener("cancel",e=>{e.preventDefault();close(content)});content.addEventListener("close",()=>{contentStage.replaceChildren();contentTrigger?.focus();contentTrigger=null});
const blocks=all(".highlight,pre,table",prose).filter(el=>!el.parentElement.closest(".highlight,pre,table")&&!el.classList.contains("lntable"));
const tableLayouts=[];
blocks.forEach(el=>{const type=el.matches("table")?"table":"code";const wrap=document.createElement("div"),bar=document.createElement("div"),scroll=document.createElement("div");wrap.className="enhanced-block";bar.className="block-tools";scroll.className="block-scroll";scroll.tabIndex=0;scroll.setAttribute("aria-label",type==="table"?"Scrollable table":"Scrollable code");
el.before(wrap);wrap.append(bar,scroll);scroll.append(el);
if(type==="code"){const copy=makeButton("Copy",()=>copyText(cleanCode(el),copy));bar.append(copy)}
const toggle=makeButton("Wrap",()=>toggle.setAttribute("aria-pressed",String(scroll.classList.toggle("wrap-lines"))));toggle.setAttribute("aria-pressed","false");bar.append(toggle);
const button=makeButton("Expand",()=>expand(el,type,button,scroll.classList.contains("wrap-lines")));bar.append(button);
if(type==="table"){
  wrap.classList.add("enhanced-table");
  bar.hidden=true;
  // Measure natural content against the actual available scroll box, not
  // against viewport width (the reading pane can have a sidebar).
  function updateTable(){
    const wrapped=scroll.classList.contains("wrap-lines");
    if(wrapped)scroll.classList.remove("wrap-lines");
    const overflows=scroll.scrollWidth>scroll.clientWidth+1;
    if(wrapped&&overflows)scroll.classList.add("wrap-lines");
    else if(wrapped)toggle.setAttribute("aria-pressed","false");
    bar.hidden=!overflows;
    if(overflows){
      scroll.tabIndex=0;
      scroll.setAttribute("role","region");
      scroll.setAttribute("aria-label","Scrollable table");
    }else{
      scroll.removeAttribute("tabindex");
      scroll.removeAttribute("role");
      scroll.removeAttribute("aria-label");
    }
  }
  tableLayouts.push(updateTable);
  updateTable();
  if("ResizeObserver" in window){
    const observer=new ResizeObserver(updateTable);
    observer.observe(scroll);
    observer.observe(el);
  }
}
});
if(tableLayouts.length){
  const updateTables=()=>tableLayouts.forEach(update=>update());
  window.addEventListener("resize",updateTables);
  window.addEventListener("load",updateTables);
  if("ResizeObserver" in window)new ResizeObserver(updateTables).observe(prose);
}
})();