"""Test the real homepage at desktop and mobile viewport sizes."""
import functools
import http.server
import pathlib
import shutil
import subprocess
import sys
import tempfile
import threading

public = pathlib.Path(sys.argv[1]).resolve()
chrome = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
assert chrome, "Chrome is required"
script = r"""
<script>
window.addEventListener("load", async () => {
  const result = document.createElement("output");
  result.id = "index-test-result";
  document.body.append(result);
  const assert = (ok, msg) => { if (!ok) throw Error(msg); };
  const q = s => document.querySelector(s);
  try {
    const main = q(".blog-index"), controls = q("[data-index-controls]");
    assert(controls.closest(".site-header") && !controls.hidden, "Index controls missing");
    assert(!q("[data-reading-controls]"), "Article controls leaked into index");
    assert(main.dataset.indexMode === "adaptive", "Adaptive is not default");
    const count = main.querySelectorAll(".article-preview").length;
    assert(count > 1, "Posts missing");
    const bounds = () => main.getBoundingClientRect();
    const centered = () => Math.abs(bounds().left - (document.documentElement.clientWidth - bounds().right)) < 3;
    if (innerWidth > 3000) {
      assert(main.dataset.indexFit === "true", "4K title measurement unexpectedly exceeds 80%");
      assert(centered(), "Adaptive index not centered at 4K");
      assert(bounds().width <= document.documentElement.clientWidth * .8 + 2, "Centered width exceeds 80%");
    }
    q("[data-index-position=left]").click();
    assert(main.dataset.indexMode === "left", "Left mode failed");
    const left = bounds().left;
    q("[data-index-position=center]").click();
    assert(centered(), "Centered mode failed");
    if (innerWidth > 3000) assert(bounds().left > left + 50, "Centering did not move index");
    assert(localStorage.getItem("a4-blog-index-position") === "center", "Preference not persisted");
    q("[data-index-position=adaptive]").click();
    assert(q("[data-index-position=adaptive]").getAttribute("aria-pressed") === "true", "Selected state missing");
    assert(main.querySelectorAll(".article-preview").length === count, "Positioning changed article list");
    assert(document.documentElement.scrollWidth <= innerWidth + 1, "Page overflow");
    result.textContent = "PASS";
  } catch(error) { result.textContent = "FAIL: " + error.message; }
});
</script>
"""
with tempfile.TemporaryDirectory() as tmp:
    root = pathlib.Path(tmp)
    (root / "blog").symlink_to(public, target_is_directory=True)
    target = public / "index-position-test.html"
    page = (public / "index.html").read_text()
    at = page.lower().rfind("</body>")
    assert at >= 0
    target.write_text(page[:at] + script + page[at:])
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *_args):
            pass
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=tmp))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        for width in (3840, 1600, 390):
            url = f"http://127.0.0.1:{server.server_port}/blog/{target.name}"
            run = subprocess.run([chrome, "--headless", "--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu",
                                  f"--window-size={width},950", "--virtual-time-budget=12000", "--dump-dom", url],
                                 capture_output=True, text=True, timeout=60)
            assert run.returncode == 0 and 'id="index-test-result">PASS</output>' in run.stdout, (
                f"Index check failed at {width}px: " + run.stdout[-1800:] + run.stderr[-800:])
            print(f"Index positioning checks passed at {width}px")
    finally:
        server.shutdown()
        server.server_close()
        target.unlink(missing_ok=True)
