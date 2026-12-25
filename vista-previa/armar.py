#!/usr/bin/env python3
"""Arma la vista previa: la app de app/index.html con Firebase, INE y pagos simulados, en un solo archivo.
Uso: python3 vista-previa/armar.py salida.html"""
import pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
s = (R / 'app/index.html').read_text()

def cambia(a, b, veces=1):
    global s
    if s.count(a) != veces:
        sys.exit(f'No encontré {veces} vez/veces en app/index.html: {a[:90]}')
    s = s.replace(a, b)

cambia("import * as F from './fb.js';\n", '')
cambia("import {firebaseConfig, WHATSAPP_HAYJALE, SERVIDOR_URL} from './config.js';\n", (R / 'vista-previa/simulado.js').read_text())
cambia("location.href=d.url", "await VISTA.ir(d.url)", 2)
cambia("async function llamar(ruta,body){", "async function llamar(ruta,body){return VISTA.servidor(ruta,body);")
cambia("if(SRV)fetch(SRV+'/')", "if(false)fetch(SRV+'/')")
cambia("if('serviceWorker' in navigator&&!emu)navigator.serviceWorker.register('sw.js').catch(()=>{});", 'VISTA.empezar();')
cambia("location.origin+location.pathname", "'el link de Hay Jale'", 2)
# Los mapas de calles no cargan dentro de la vista previa: se ponen los nombres de los municipios.
s, n = re.subn(r"L\.tileLayer\('https://[^']*',\{[^}]*\}\)\.addTo\(m\);", 'VISTA.nombres(m);', s)
if n != 2: sys.exit('Cambió el mapa')
cambia('<link rel="stylesheet" href="vendor/leaflet.css">', '<style>' + re.sub(r'url\((?!data:)[^)]*\)', 'none', (R / 'app/vendor/leaflet.css').read_text()) + '</style>')
cambia('<script src="vendor/leaflet.js"></script>', '<script>' + (R / 'app/vendor/leaflet.js').read_text().replace('//# sourceMappingURL=leaflet.js.map', '') + '</script>')
s = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?', '', s)
s = re.sub(r'href="privacidad\.html[^"]*"', 'href="https://antoniomontelon.github.io/hay-jale/app/privacidad.html"', s)
s = re.sub(r'<title>.*?</title>', '<title>Hay Jale: vista previa</title>\n<meta name="claude:search" content="Vista previa de una app de trabajo para la construcción, con personas y empresas inventadas. Se puede entrar como patrón o como trabajador, publicar vacantes, decir Jalo y ver los planes, sin guardar ni cobrar nada.">', s, count=1)
cambia(', viewport-fit=cover', '')
cambia('<div id="app">', '<div id="vista"></div>\n<div id="app">')
cambia('</head>', '''<style>
:root{color-scheme:light}
#vista{max-width:480px;margin:0 auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 16px;background:#1C1917;color:#fff;font:14px Inter,system-ui,sans-serif}
#vista strong{order:-2;flex:1}#vista select,#vista button{min-height:44px;border-radius:8px;border:0;font:600 16px Inter,system-ui,sans-serif;padding:0 10px}
#vista select{flex:1 1 100%;min-width:0;background:#fff;color:#1C1917}#vista label{flex:1 1 100%}#vista button{order:-1;margin-left:auto;background:#44403C;color:#fff;font-size:14px}
</style>
</head>''')
pathlib.Path(sys.argv[1]).write_text(s)
print('Listo', len(s))
