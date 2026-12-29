import os, sys, base64, hmac, io, re, copy, json, difflib, threading, webbrowser
from pathlib import Path
from urllib.parse import urljoin, urlparse, quote
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import requests, openpyxl
from bs4 import BeautifulSoup

BASE = Path(__file__).parent
START = "https://mnregaweb2.dord.gov.in/netnrega/homestciti.aspx?state_code=18&state_name=MAHARASHTRA&lflag=eng&labels=labels"
S = requests.Session()
S.headers.update({
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9,mr;q=0.8",
    "Referer": "https://mnregaweb2.dord.gov.in/netnrega/",
    "Upgrade-Insecure-Requests": "1"})
def fetch(url):
    h = urlparse(url).hostname or ""
    if not (h.endswith(".gov.in") or h.endswith(".nic.in")):
        raise ValueError("फक्त सरकारी पोर्टलची लिंक चालेल")
    r = S.get(url, timeout=180); r.raise_for_status(); r.encoding = "utf-8"
    return BeautifulSoup(r.text, "html.parser"), r.url

def links(level, url):
    soup, base = fetch(url or START); out = []
    for a in soup.find_all("a", href=True):
        h, t = a["href"], " ".join(a.get_text(" ").split())
        ok = {"district": "Homedist" in h, "taluka": "PoIndexFrame" in h,
              "gp": "IndexFrame.aspx" in h and "PoIndexFrame" not in h}[level]
        if ok and t: out.append({"name": t, "url": urljoin(base, h)})
    if not out: raise ValueError("पोर्टलवर यादी सापडली नाही. पुन्हा प्रयत्न करा.")
    return out

def cells(tr):
    return [" ".join(c.get_text(" ").split()) for c in tr.find_all(["td", "th"], recursive=False)]

def parse(soup):
    head, rows, seen = [], [], set()
    for table in soup.find_all("table"):
        if table.find("table"): continue
        trs = [cells(t) for t in table.find_all("tr")]
        for i, r in enumerate(trs):
            if len(r) > 3 and r[:3] == ["1", "2", "3"]:
                head = head or (trs[i-1] if i else r)
                for d in trs[i+1:]:
                    if len(d) == len(r) and tuple(d) not in seen:
                        seen.add(tuple(d)); rows.append(d)
                break
        else:  # पुढील पानांचे टेबल: फक्त तेच शीर्षक
            if head and trs and trs[0] == head:
                for d in trs[1:]:
                    if len(d) == len(head) and tuple(d) not in seen:
                        seen.add(tuple(d)); rows.append(d)
    if not head:  # क्रमांक ओळ नसलेले रिपोर्ट
        tables = [t for t in soup.find_all("table") if not t.find("table")]
        if tables:
            trs = [c for c in (cells(t) for t in max(tables, key=lambda t: len(t.find_all("tr"))).find_all("tr")) if c]
            if len(trs) > 1: head, rows = trs[0], [r for r in trs[1:] if len(r) == len(trs[0])]
    if not rows: raise ValueError("या पेजवर माहिती सापडली नाही")
    return {"head": head, "rows": rows}

KEYS = {"1a":"Reg 1-A","1b":"Reg 1-B","1c":"Reg 1-C","1d":"Reg 1-D","3":"Register - III",
        "4a":"Reg IV-A","4b":"Reg IV-B","asset":"मत्तेचा","7":"Register - VII"}
REPORT = {"1a":"/employment_register_report.aspx","3":"state_html/empprov.aspx",
          "4a":"/work_register.aspx","7":"/material_register.aspx"}

def number_row(ws):
    for r in range(1, ws.max_row+1):
        if [str(ws.cell(r, c).value).strip() for c in (1, 2, 3)] in (["1","2","3"], ["१","२","३"]): return r

def formats():
    wb, out = openpyxl.load_workbook(BASE / "template.xlsx"), {}
    for k, part in KEYS.items():
        ws = next(s for s in wb if part in s.title); n = number_row(ws)
        out[k] = [str(c.value) for c in ws[n-1] if c.value is not None] if n else []
    return out

def report_url(gp, key):
    soup, base = fetch(gp)
    for a in soup.find_all("a", href=True):
        if REPORT[key] in "/" + a["href"]: return urljoin(base, a["href"])
    raise ValueError("या ग्रामपंचायतीच्या पेजवर रिपोर्टची लिंक सापडली नाही")

CODE = r"\d{7,}/[A-Za-z]{1,}/(?:[A-Za-z0-9]+/)*\d+"

def works(gp):
    soup, base = fetch(report_url(gp, "3")); out = {}
    for a in soup.find_all("a", href=True):
        t = " ".join(a.get_text(" ").split()); m = re.search(CODE, t)
        if m and not a["href"].startswith("javascript"):
            out.setdefault(m.group(), {"url": urljoin(base, a["href"]), "name": t})
    if not out: raise ValueError("Work Name (Work Code) च्या लिंक सापडल्या नाहीत. कामाचे पेज Ctrl+S करून निवडा.")
    return list(out.values())

def pay_parse(soup):
    """Consolidate Payment Detail पेज"""
    head, rows, card, code, village = None, [], "", "", ""
    opt = soup.select_one("select option[selected]")
    for text in ([opt.get_text()] if opt else []) + [soup.get_text(" ")]:
        m = re.search(CODE, text)
        if m: code = m.group(); break
    for tr in soup.find_all("tr"):
        r = cells(tr); low = [x.lower().replace(" ", "") for x in r]
        if "jobcardno." in low and "musterrollno." in low: head = r; continue
        if not head: continue
        v = re.search(r"Villages?\s*:\s*(.+)", " ".join(r))
        if v: village = v.group(1).strip(); continue
        if any("subtotal" in x for x in low): card = ""; continue
        if len(r) == len(head) and r[0].isdigit():
            card = r[1] or card
            rows.append([r[0], card] + r[2:] + [code, village])
    if not rows: raise ValueError("या कामावर मजुरांची नोंद सापडली नाही")
    return {"head": head + ["Work Code", "Village"], "rows": rows}

MUSTER = "https://mnregaweb2.dord.gov.in/netnrega/state_html/emuster_wagelist_rpt.aspx?payload=-ptOuPJZXeQo1RtccdiPB_n9SznleX7Jg-rd1O963jcdoEgQtEM3E_ZD9XrTNEjq8_DxI9s6Ih3p-SB5-PJjJTw3QMPhBilkQ4MKe4v7EqOn7UaFtveXfCnCUW0iTic3_1jjfDuSDTGhhiTBS0y9970w5PkTsmJi57sAvpxVVnxlRdQGL8mmN7caoj6dr2X50zXJC3mxwwmf_A6sTxShhdO6uu8wJGPPUV9KgGZJHOh47A7MiAhvUvzg5WZw50qaPt83LaCYm046BLp5FiBxOw"

def norm(t): return re.sub(r"[\s\u200c\u200d.\-]|\((unskilled|semi-?skilled|skilled|mate)\)", "", t.lower())

def grid(table):
    out, used = [], {}
    for r, tr in enumerate(table.find_all("tr")):
        row, c = [], 0
        for td in tr.find_all(["td", "th"], recursive=False):
            while (r, c) in used: row.append(used[(r, c)]); c += 1
            v = " ".join(td.get_text(" ").split())
            for _ in range(int(td.get("colspan", 1))):
                for k in range(1, int(td.get("rowspan", 1))): used[(r+k, c)] = v
                row.append(v); c += 1
        while (r, c) in used: row.append(used[(r, c)]); c += 1
        out.append((tr, row))
    return out

def named(url, name, step):
    soup, base = fetch(url)
    for a in soup.find_all("a", href=True):
        if norm(a.get_text()) == norm(name): return urljoin(base, a["href"])
    raise ValueError(f"e-Muster: {step} '{name}' सापडला नाही")

def parse_muster(soup):
    """{जॉबकार्ड|नाव: खात्यात जमा दिनांक}"""
    out = {}
    for table in soup.find_all("table"):
        col = None
        for _, row in grid(table):
            if col is None:
                col = next((i for p in (r"credit(ed)?date", r"dateofpayment|paymentdate|जमा") for i, x in enumerate(row) if len(x) < 60 and re.search(p, norm(x))), None)
                continue
            line = " ".join(row); card = re.search(r"[A-Z]{2}-\d{2}-\d{3}-\d{3}-\d{3}/[\w-]+", line)
            date = re.search(r"\d{2}[/-]\d{2}[/-]\d{4}", row[col]) if col < len(row) else None
            if not card or not date: continue
            for x in row[:4]:
                name = x.split(card.group())[0]
                name = re.sub(r"\(.*?\)", "", name).strip()
                if name and not name.isdigit(): out[card.group() + "|" + norm(name)] = date.group()
    return out

def keyed(prefix, found):
    out, cards = {prefix + k: v for k, v in found.items()}, {}
    for k, v in found.items(): cards.setdefault(k.split("|")[0], set()).add(v)
    out.update({prefix + c: v.pop() for c, v in cards.items() if len(v) == 1})
    return out

def muster_file(soup):
    """सेव्ह केलेले एक मस्टर पेज"""
    text = " ".join(soup.get_text(" ").split())
    no = re.search(r"(?:Muster\s*Roll\s*No|MSR\s*No|हजेरी\s*(?:पट|पत्रक)\s*क्रमांक)\.?\s*[:\-]?\s*(\d+)", text, re.I)
    code, found = re.search(CODE, text), parse_muster(soup)
    if not (no and code and found): raise ValueError("या पेजवर मस्टर क्रमांक, Work Code किंवा A/c Credited Date सापडली नाही")
    return {"dates": keyed(no.group(1) + "|" + code.group() + "|", found)}

def muster(d):
    url = MUSTER
    for name, step in ((d["district"], "जिल्हा"), (d["taluka"], "तालुका")):
        url = named(url, name, step)
    soup, base = fetch(url); link = None
    for table in soup.find_all("table"):
        col = None
        for tr, row in grid(table):
            col = next((i for i, x in enumerate(row) if "musterrollcovered" in norm(x)), col)
            if col is not None and norm(d["gp"]) in map(norm, row):
                tds = tr.find_all(["td", "th"], recursive=False)
                a = tds[col].find("a", href=True) if col < len(tds) else None
                if a: link = urljoin(base, a["href"])
    if not link: raise ValueError("e-Muster: ग्रामपंचायतीचा Muster Roll आकडा सापडला नाही")
    soup, base = fetch(link); want = {tuple(x) for x in d["wanted"]}; numbers = {n for _, n in want}
    dates, opened, done = {}, set(), set()
    for a in soup.find_all("a", href=True):
        no, url = a.get_text(strip=True), urljoin(base, a["href"])
        if no not in numbers or url in done or a["href"].startswith("javascript"): continue
        done.add(url); page = fetch(url)[0]; code = re.search(CODE, page.get_text(" "))
        if code and (code.group(), no) in want:
            opened.add((code.group(), no))
            dates.update(keyed(no + "|" + code.group() + "|", parse_muster(page)))
    return {"dates": dates, "opened": len(opened), "wanted": len(want)}

def excel(d):
    wb = openpyxl.load_workbook(BASE / "template.xlsx")
    ws = next(s for s in wb if KEYS[d["key"]] in s.title)
    for s in list(wb):
        if s is not ws: wb.remove(s)
    n = number_row(ws)
    if n and d["rows"]:
        cols = len(d["rows"][0])
        styles = [copy.copy(ws.cell(n+1, c+1)._style) for c in range(cols)]
        for m in list(ws.merged_cells.ranges):
            if m.min_row > n: ws.unmerge_cells(str(m))
        ws.delete_rows(n+1, ws.max_row)
        for row in ws.iter_rows(max_row=n):
            for c in row:
                if "MAHARASHTRA" in str(c.value): c.value = d["place"]
        for i, row in enumerate(d["rows"]):
            for c, v in enumerate(row):
                cell = ws.cell(n+1+i, c+1)
                cell.value = v or None
                if v: cell.data_type = "s"
                cell._style = copy.copy(styles[c])
    b = io.BytesIO(); wb.save(b); return b.getvalue()

PASSWORD = os.environ.get("APP_PASSWORD", "")

class H(BaseHTTPRequestHandler):
    def allowed(self):
        if not PASSWORD: return True
        try: given = base64.b64decode(self.headers.get("Authorization", "")[6:]).decode().split(":", 1)[1]
        except Exception: given = ""
        if hmac.compare_digest(given.encode(), PASSWORD.encode()): return True
        self.send_response(401); self.send_header("WWW-Authenticate", 'Basic realm="nrega", charset="UTF-8"')
        self.send_header("Content-Length", "0"); self.end_headers()
        return False
    def send(self, body, kind="application/json; charset=utf-8", code=200):
        if not isinstance(body, bytes): body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code); self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        if not self.allowed(): return
        if self.path == "/": return self.send((BASE/"index.html").read_bytes(), "text/html; charset=utf-8")
        self.send({"error": "not found"}, code=404)
    def do_POST(self):
        if not self.allowed(): return
        try:
            if self.headers.get("Content-Type") != "application/json": raise ValueError("चुकीची विनंती")
            if int(self.headers["Content-Length"]) > 30_000_000: raise ValueError("फाईल फार मोठी आहे")
            d = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            p = self.path
            if p == "/links": out = links(d["level"], d.get("url"))
            elif p == "/formats": out = formats()
            elif p == "/works": out = works(d["gp"])
            elif p == "/muster": out = muster(d)
            elif p == "/musterfile": out = muster_file(BeautifulSoup(d["html"], "html.parser"))
            elif p == "/data":
                if d["key"] == "3": out = pay_parse(fetch(d["url"])[0])
                else: out = parse(fetch(report_url(d["gp"], d["key"]))[0])
            elif p == "/parse":
                soup = BeautifulSoup(d["html"], "html.parser")
                out = pay_parse(soup) if d["key"] == "3" else parse(soup)
            elif p == "/excel": return self.send(excel(d), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
            else: raise ValueError("अज्ञात विनंती")
            self.send(out)
        except Exception as e:
            self.send({"error": str(e)}, code=500)

if __name__ == "__main__":
    cloud = "PORT" in os.environ
    host = os.environ.get("HOST") or ("0.0.0.0" if cloud else "127.0.0.1")
    port = int(os.environ.get("PORT", 8765))
    if host != "127.0.0.1" and not PASSWORD:
        sys.exit("APP_PASSWORD सेट करा (पासवर्डशिवाय ॲप इतरांसाठी उघडणार नाही)")
    srv = ThreadingHTTPServer((host, port), H)
    if host == "127.0.0.1": threading.Timer(1, lambda: webbrowser.open(f"http://127.0.0.1:{port}")).start()
    print(f"App running on port {port}", flush=True)
    srv.serve_forever()
