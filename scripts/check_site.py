"""Check links in the Jekyll output without starting a server or fetching URLs."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1] / "_site"
# This course has its own GitHub Pages deployment under the same hostname.
EXTERNAL_PATHS = ("/advanced-mathematics-c-tutorial/",)


# Match both old public routes and unlinked attachments copied by Jekyll.
RETIRED = re.compile(
    r"/(?:publications?|files/(?:MCM_Final_Essay|ResistanceInShadesOfGrey)\.pdf|"
    r"learning|coursenote|blog|wordpress/blog-posts|year-archive|tags|categories|"
    r"images/news|assets/course-notes|assets/course-diagrams)(?:/|\.html\b|$)"
    r"|/(?:images/HomePage[.-]|files/WesternModernPhilosophy-|news/2026-10-26-tsinghua-run|"
    r"assets/js/note-search\.js|assets/css/course-notes\.css|feed\.xml)"
    r"|SchoolNote|SelfStudy|周一，在清华跑步和拍照",
    re.IGNORECASE,
)


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.duplicates = set()
        self.links = []
        self.meta = {}
        self.graphs = []
        self.in_schema = False
        self.canonical = None
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href")
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name")
            self.meta[key] = attrs.get("content", "")
        if tag == "script":
            self.in_schema = attrs.get("type") == "application/ld+json"
        if "id" in attrs:
            if attrs["id"] in self.ids:
                self.duplicates.add(attrs["id"])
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


    def handle_endtag(self, tag):
        if tag == "script":
            self.in_schema = False

    def handle_data(self, data):
        if self.in_schema:
            self.graphs.append(json.loads(data)["@graph"])


def check_metadata(pages, urls, errors):
    indexed = set()
    for name, page in pages.items():
        meta = page.meta
        if "noindex" in meta.get("robots", ""):
            if page.graphs:
                errors.add(f"{name}: structured data on excluded page")
            continue
        url = page.canonical
        if not url or url in indexed or url != meta.get("og:url"):
            errors.add(f"{name}: missing, repeated or inconsistent canonical")
        indexed.add(url)
        for key in ("title", "description", "image", "image:alt"):
            value = meta.get("og:" + key)
            if not value or value != meta.get("twitter:" + key):
                errors.add(f"{name}: inconsistent share {key}")
        if len(page.graphs) != 1:
            errors.add(f"{name}: expected one JSON-LD graph")
            continue
        graph = page.graphs[0]
        node = next((item for item in graph if item.get("url") == url and item["@type"].endswith("Page")), {})
        if not node or node.get("name") != meta.get("og:title") or not (
            node.get("description") == meta.get("description") == meta.get("og:description")
        ):
            errors.add(f"{name}: JSON-LD does not match page metadata")
        entity = node.get("mainEntity", {})
        if name.startswith("publication/"):
            pdf = entity.get("encoding", {}).get("contentUrl")
            if not entity.get("author") or not pdf or pdf not in [urljoin(url, link) for link in page.links]:
                errors.add(f"{name}: check authors and PDF in JSON-LD")
        for work in entity.get("itemListElement", []):
            if work.get("url") not in urls:
                errors.add(f"{name}: missing work in sitemap")
    if indexed != {url for url in urls if not url.endswith(".pdf")}:
        errors.add("Indexable HTML canonicals differ from sitemap")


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
    check_metadata(pages, urls, errors)
    for name, page in pages.items():
        for identifier in page.duplicates:
            errors.add(f"{name}: duplicate id {identifier}")
    for name in files:
        if name.lower().endswith(".pdf"):
            with (ROOT / name).open("rb") as pdf:
                header = pdf.read(5)
                pdf.seek(max(0, (ROOT / name).stat().st_size - 1024))
                if header != b"%PDF-" or b"%%EOF" not in pdf.read():
                    errors.add(f"{name}: invalid or truncated PDF")
        if RETIRED.search("/" + name):
            errors.add(f"Retired file in build: {name}")
        if name.endswith((".html", ".xml", ".json", ".js", ".css", ".txt")):
            match = RETIRED.search(unquote((ROOT / name).read_text(encoding="utf-8")))
            if match:
                errors.add(f"{name} contains retired content: {match.group()}")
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
