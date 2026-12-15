"""Check links in the Jekyll output without starting a server or fetching URLs."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1] / "_site"
# This course has its own GitHub Pages deployment under the same hostname.
EXTERNAL_PATHS = ("/advanced-mathematics-c-tutorial/",)


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag in ("a", "link", "script", "img", "source", "video", "audio"):
            for key in ("href", "src", "poster"):
                if attrs.get(key):
                    self.links.append(attrs[key])
            candidates = attrs.get("srcset", "")
            if "data:" not in candidates:
                self.links.extend(x.split()[0] for x in candidates.split(",") if x.strip())
        if tag == "meta" and attrs.get("property") == "og:image":
            self.links.append(attrs.get("content", ""))


def main():
    if not (ROOT / "index.html").is_file():
        raise SystemExit("Build the site with bundle exec jekyll build first.")
    sitemap = ET.parse(ROOT / "sitemap.xml")
    urls = [node.text for node in sitemap.iterfind(".//{*}loc")]
    if not urls:
        raise SystemExit("Empty sitemap")
    origin = urlsplit(urls[0])
    files = {p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*") if p.is_file()}
    pages = {name: Page(ROOT / name) for name in sorted(files) if name.endswith(".html")}
    sources = {name: page.links for name, page in pages.items()}
    sources["sitemap.xml"] = urls
    errors = set()
    checked = fragments = 0
    for source, links in sources.items():
        base = urljoin(origin.geturl(), "/" + source)
        for link in links:
            target = urlsplit(urljoin(base, link))
            if target.hostname != origin.hostname or target.path.startswith(EXTERNAL_PATHS):
                continue
            name = unquote(target.path).lstrip("/")
            if target.path.endswith("/"):
                name += "index.html"
            elif name not in files and name + ".html" in files:
                name += ".html"
            checked += 1
            if name not in files:
                errors.add(f"{source} -> {link} (missing file)")
            elif target.fragment and name in pages:
                fragments += 1
                if unquote(target.fragment) not in pages[name].ids:
                    errors.add(f"{source} -> {link} (missing anchor)")
    print(f"{len(pages)} HTML files, {checked} local references, {fragments} anchors")
    if errors:
        raise SystemExit("\n".join(sorted(errors)))


if __name__ == "__main__":
    main()
