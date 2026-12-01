# Serveur local sans cache (pour que l'iPad charge toujours la dernière version).
# Usage : python serveur.py [adresse] [port]   ex. python serveur.py 192.168.0.50 4200
import sys, os, http.server, functools
class SansCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        super().end_headers()
adr = sys.argv[1] if len(sys.argv) > 1 else '127.0.0.1'
port = int(sys.argv[2]) if len(sys.argv) > 2 else 4200
h = functools.partial(SansCache, directory=os.path.dirname(os.path.abspath(__file__)))
print('Atelier Gabriel sur http://%s:%d' % (adr, port))
http.server.ThreadingHTTPServer((adr, port), h).serve_forever()
