"""Exercise the real generated site with the runner's headless Chrome."""
import functools
import http.server
import pathlib
import shutil
import subprocess
import sys
import tempfile
import threading
from urllib.parse import quote

public = pathlib.Path(sys.argv[1]).resolve()
chrome = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
assert chrome, "Chromium or Google Chrome is required for the browser checks"
article = public / "post/2026/062-shell-startup-files/index.html"
assert article.exists(), f"Missing representative diagram article: {article}"
# The website is hosted under /blog/, even in the preview.
with tempfile.TemporaryDirectory() as tmp:
    root = pathlib.Path(tmp)
    (root / "blog").symlink_to(public, target_is_directory=True)
    target = article.with_name("viewer-test.html")
    script = r"""
<script>
// Insert deterministic tables before the deferred blog script enhances them.
const fixtureProse=document.querySelector("[data-prose]");
for(const [id,cells] of [["small-table",["A","B"]],["wide-table",Array(16).fill("A long representative column heading")]]){
  const table=document.createElement("table");
  table.id=id;
  const row=table.createTHead().insertRow();
  for(const text of cells){
    const th=document.createElement("th");
    th.textContent=text;
    row.append(th);
  }
  fixtureProse.append(table);
}
window.addEventListener("load", async () => {
  const result = document.createElement("output");
  result.id = "browser-test-result";
  document.body.append(result);
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  const q = (s) => document.querySelector(s);
  const pause = () => new Promise(resolve => setTimeout(resolve, 150));
  const key = (el, k, shiftKey=false) => el.dispatchEvent(new KeyboardEvent("keydown",{key:k,shiftKey,bubbles:true,cancelable:true}));
  try {
    assert(q("[data-prose]"),"Article body missing");
    const toc=q("[data-toc]"), details=q("[data-toc-details]"), tocButton=q("[data-toc-toggle]");
    assert(toc&&!toc.hidden&&details&&tocButton,"Long article TOC missing");
    if(matchMedia("(min-width: 1450px)").matches){
      assert(details.open&&!tocButton.parentElement.hidden,"Desktop TOC should start expanded");
      const withSidebar=q("[data-prose]").getBoundingClientRect().width;
      tocButton.click();
      assert(toc.hidden&&tocButton.getAttribute("aria-pressed")==="false","Hide sidebar failed");
      assert(q("[data-prose]").getBoundingClientRect().width>withSidebar,"Hidden sidebar still occupies space");
      assert(localStorage.getItem("a4-blog-toc-sidebar")==="off","Sidebar preference not saved");
      tocButton.click();
      assert(!toc.hidden&&details.open&&tocButton.getAttribute("aria-pressed")==="true","Show sidebar failed");
      assert(localStorage.getItem("a4-blog-toc-sidebar")==="on","Show preference not saved");
    }else{
      assert(!details.open&&tocButton.parentElement.hidden,"Inline TOC should start folded");
      details.querySelector("summary").click();
      assert(details.open,"Expand inline TOC failed");
      await pause();
      details.querySelector("summary").click();
      assert(!details.open,"Fold inline TOC failed");
      await pause();
    }
    const diagram = [...document.querySelectorAll("[data-prose] img")].find(i=>i.src.includes("session-overview"));
    assert(diagram,"Diagram missing");
    assert(diagram.src.endsWith(".svg"),"Inline diagram is not SVG");
    assert(diagram.dataset.rasterSrc?.endsWith(".png"),"Inline PNG alternative missing");
    const prose=q("[data-prose]");
    const availableWidth=Math.min(prose.clientWidth,document.documentElement.clientWidth);
    for(const inline of prose.querySelectorAll("img")){
      const rect=inline.getBoundingClientRect();
      assert(rect.height<=innerHeight*.9+2,"Inline image exceeds viewport height: "+inline.src);
      assert(rect.width<=availableWidth+2,"Inline image exceeds available width: "+inline.src);
    }
    // Deliberately oversized portrait and landscape images, plus a small image.
    // Exercise the CSS with known intrinsic dimensions, not just current assets.
    for(const [w,h] of [[600,4800],[4800,600],[40,60]]){
      const sample=document.createElement("img");
      sample.src="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><rect width="'+w+'" height="'+h+'"/></svg>');
      prose.append(sample);await sample.decode();
      const rect=sample.getBoundingClientRect();
      assert(rect.width>0&&rect.height>0,"Inline sample not rendered");
      assert(rect.width<=availableWidth+2&&rect.height<=innerHeight*.9+2,"Inline sample exceeds viewport");
      assert(Math.abs(rect.width/rect.height-w/h)<.03,"Inline sample aspect ratio changed");
      assert(rect.width<=w+1&&rect.height<=h+1,"Inline sample unnecessarily upscaled");
      sample.remove();
    }
    (diagram.closest("a")||diagram).click();
    const d=q("#media-viewer"), stage=q(".viewer-stage"), img=q(".viewer-stage img");
    assert(d.open,"Image viewer did not open");
    assert(getComputedStyle(img).maxHeight==="none","Inline height cap leaked into image viewer");
    await pause();
    assert(img.src.endsWith(".svg"),"SVG was not selected");
    assert(!q("[data-svg]").hidden&&q("[data-svg]").href.endsWith(".svg"),"SVG source link missing");
    assert(!q("[data-d2]").hidden&&q("[data-d2]").href.endsWith(".d2"),"D2 source link missing");
    assert(q("[data-download]").hasAttribute("download"),"Download missing");
    assert(!q("[data-preview-download]").hidden,"PNG download missing");
    assert(!q("[data-image-formats]").hidden,"Format toggle missing");
    q("[data-format=png]").click();await pause();
    assert(img.src.endsWith(".png"),"PNG toggle failed");
    assert(q("[data-download]").href.endsWith(".png"),"PNG download not selected");
    assert(q("[data-format=png]").getAttribute("aria-pressed")==="true","PNG selection missing");
    key(stage,"v");await pause();
    assert(img.src.endsWith(".svg"),"SVG keyboard toggle failed");
    assert(q("[data-download]").href.endsWith(".svg"),"SVG download not selected");
    key(stage,"0");assert(q("[data-media-status]").textContent.includes("100%"),"Actual size shortcut failed");
    key(stage,"+");assert(q("[data-media-status]").textContent.includes("125%"),"Zoom shortcut failed");
    const transform=img.style.transform;key(stage,"ArrowRight");assert(transform!==img.style.transform,"Pan shortcut failed");
    key(stage,"r");assert(img.style.transform.includes("90deg"),"Rotate shortcut failed");
    const before=stage.dataset.background;key(stage,"b");assert(stage.dataset.background!==before,"Background shortcut failed");
    key(stage,"f");assert(img.style.transform.includes("rotate(0deg)"),"Fit shortcut failed");
    const firstImage=img.src;
    key(stage,"ArrowRight",true);await pause();assert(img.src!==firstImage,"Next image shortcut failed");
    key(stage,"ArrowLeft",true);await pause();assert(img.src===firstImage,"Previous image shortcut failed");
    d.dispatchEvent(new Event("cancel",{cancelable:true}));await pause();assert(!d.open,"Escape/cancel failed");
    const small=q("#small-table"), smallWrap=small.closest(".enhanced-block");
    assert(smallWrap,"Small table enhancement missing");
    const smallScroll=smallWrap.querySelector(".block-scroll");
    assert(smallWrap.querySelector(".block-tools").hidden,"Small table has unnecessary controls");
    assert(!smallScroll.hasAttribute("tabindex"),"Fitting table adds a tab stop");
    assert(smallWrap.getBoundingClientRect().width<=small.getBoundingClientRect().width+2,"Small table container stretches");
    assert(small.getBoundingClientRect().width<200,"Small table inflated");
    const wide=q("#wide-table"),table=wide.closest(".enhanced-block");
    const wideScroll=table.querySelector(".block-scroll");
    assert(!table.querySelector(".block-tools").hidden,"Overflowing table controls missing");
    assert(wideScroll.scrollWidth>wideScroll.clientWidth,"Wide table should scroll");
    assert(wideScroll.tabIndex===0,"Wide table not keyboard scrollable");
    const inlineWrap=[...table.querySelectorAll("button")].find(b=>b.textContent==="Wrap");
    inlineWrap.click();await pause();
    assert(wideScroll.classList.contains("wrap-lines")&&inlineWrap.getAttribute("aria-pressed")==="true","Inline table wrap failed");
    assert(!table.querySelector(".block-tools").hidden,"Wrapped table lost controls");
    inlineWrap.click();await pause();
    // Force the actual reading pane narrower, then restore it. The short table
    // must respond to available space even when the viewport is unchanged.
    // In dump-dom virtual time, compositor frames (and thus ResizeObserver
    // delivery) are not guaranteed. Exercise the synchronous resize fallback.
    const initialWidth=prose.style.width;
    prose.style.width="40px";window.dispatchEvent(new Event("resize"));await pause();
    assert(!smallWrap.querySelector(".block-tools").hidden,"Controls not shown when pane shrinks");
    prose.style.width=initialWidth;window.dispatchEvent(new Event("resize"));await pause();
    assert(smallWrap.querySelector(".block-tools").hidden,"Controls not hidden when pane grows");
    [...table.querySelectorAll("button")].find(b=>b.textContent==="Expand").click();
    const content=q("#content-viewer");assert(content.open&&q(".content-stage table"),"Expanded table failed");
    q("[data-content-wrap]").click();assert(q(".content-stage").classList.contains("wrap-lines"),"Table wrap failed");
    q("[data-content-close]").click();await pause();
    const code=[...document.querySelectorAll(".enhanced-block")].find(b=>b.querySelector("pre"));
    assert(code,"Code enhancements missing");
    [...code.querySelectorAll("button")].find(b=>b.textContent==="Wrap").click();
    assert(code.querySelector(".block-scroll").classList.contains("wrap-lines"),"Inline code wrap failed");
    [...code.querySelectorAll("button")].find(b=>b.textContent==="Expand").click();
    assert(content.open&&q(".content-stage pre"),"Expanded code failed");
    assert(!q("[data-content-copy]").hidden,"Expanded code copy control missing");
    q("[data-content-close]").click();await pause();
    assert(q("[data-reading-width=full]").closest(".site-header"),"Reading controls must be in header");
    q("[data-reading-width=full]").click();
    q("[data-reading-align=center]").click();
    assert(q("[data-article]").dataset.align==="center","Reading alignment failed");
    assert(q("[data-reading-align=center]").getAttribute("aria-pressed")==="true","Alignment selection missing");
    assert(!q("[data-index-controls]"),"Index control leaked to article");
    assert(q("[data-article]").dataset.width==="full","Reading width failed");
    assert(document.documentElement.scrollWidth<=innerWidth+1,"Page overflow");
    result.textContent="PASS";
  } catch(error){result.textContent="FAIL: "+error.message;}
});
</script>
"""
    text = article.read_text()
    assert "</body>" in text.lower(), "Missing body"
    at = text.lower().rfind("</body>")
    target.write_text(text[:at] + script + text[at:])
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *_args):
            pass
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=tmp))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        url = f"http://127.0.0.1:{server.server_port}/blog/" + quote(str(target.relative_to(public)))
        for width in (3840, 1600, 390):
            run = subprocess.run([chrome, "--headless", "--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu",
                                  f"--window-size={width},950", "--virtual-time-budget=12000", "--dump-dom", url],
                                 capture_output=True, text=True, timeout=60)
            assert run.returncode == 0 and 'id="browser-test-result">PASS</output>' in run.stdout, (
                f"Browser check failed at {width}px: " + run.stdout[-2500:] + run.stderr[-1500:])
            print(f"Viewer interaction checks passed at {width}px")
    finally:
        server.shutdown()
        server.server_close()
        target.unlink(missing_ok=True)
