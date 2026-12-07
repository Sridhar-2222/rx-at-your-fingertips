import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8765),functools.partial(Q,directory="site")); threading.Thread(target=srv.serve_forever,daemon=True).start()
n=int(sys.argv[1]); st=sys.argv[2] if len(sys.argv)>2 else "EXAM1"; od="out/"+st.lower(); import os; os.makedirs(od,exist_ok=True); errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":440,"height":900},device_scale_factor=2)
    pg.on("pageerror",lambda e: errs.append(str(e))); pg.on("console",lambda m: m.type=="error" and errs.append(m.text))
    for i in range(n):
        pg.goto(f"http://127.0.0.1:8765/render.html?set={st}&i={i}"); pg.wait_for_selector("body[data-ready='1']",timeout=8000); pg.wait_for_timeout(150)
        pg.locator("#shot").screenshot(path=f"{od}/{i+1:02d}.png")
    b.close()
print("errors:",errs[:5])
