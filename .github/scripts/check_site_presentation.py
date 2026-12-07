"""Check that a presentation migration does not remove public pages or feed entries."""
import pathlib
import sys
import xml.etree.ElementTree as ET

before, after = map(pathlib.Path, sys.argv[1:])
def urls(root):
    return {str(p.relative_to(root)) for p in root.rglob("*.html")}
missing = sorted(urls(before) - urls(after))
assert not missing, f"Missing public HTML paths: {missing}"
def feeds(root):
    return {str(p.relative_to(root)): p for p in root.rglob("*.xml") if p.name == "index.xml"}
for path, old in feeds(before).items():
    new = after / path
    assert new.is_file(), f"Missing feed {path}"
    def entries(p):
        return [(i.findtext("guid"), i.findtext("link"), i.findtext("pubDate")) for i in ET.parse(p).findall("./channel/item")]
    assert entries(old) == entries(new), f"Changed feed entries: {path}"
home = (after / "index.html").read_text()
assert "article-preview" in home and "viewer-stage" in home
assert (after / "js/blog.js").exists()
assert (after / "css/blog.css").exists()
print(f"Preserved {len(urls(before))} HTML paths and {len(feeds(before))} feeds.")
