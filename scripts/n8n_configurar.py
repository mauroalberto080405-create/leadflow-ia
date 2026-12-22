"""
Configura n8n para LeadFlow IA usando su API pública.

    python scripts/n8n_configurar.py credenciales   # crea credenciales a partir de .env
    python scripts/n8n_configurar.py workflow       # importa/actualiza n8n/leadflow.workflow.json y lo activa

Los IDs de las credenciales creadas se guardan en n8n/.credenciales.local.json (ignorado por git)
para no duplicarlas y para enlazarlas al workflow al importarlo.
Nunca imprime secretos.
"""

from __future__ import annotations

import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # la consola de Windows usa cp1252 por defecto

RAIZ = Path(__file__).resolve().parent.parent
ARCHIVO_IDS = RAIZ / "n8n" / ".credenciales.local.json"
ARCHIVO_WORKFLOW = RAIZ / "n8n" / "leadflow.workflow.json"
N8N = "http://localhost:5678/api/v1"


def leer_env() -> dict[str, str]:
    env: dict[str, str] = {}
    for linea in (RAIZ / ".env").read_text(encoding="utf-8").splitlines():
        m = re.match(r"^([A-Z0-9_]+)=(.*)$", linea)
        if m:
            env[m.group(1)] = m.group(2).split(" #")[0].strip()
    return env


ENV = leer_env()


def api(metodo: str, ruta: str, cuerpo: dict | None = None) -> dict:
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    req = urllib.request.Request(
        N8N + ruta,
        data=datos,
        method=metodo,
        headers={"X-N8N-API-KEY": ENV["N8N_API_KEY"], "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req) as r:
            texto = r.read()
            return json.loads(texto) if texto else {}
    except urllib.error.HTTPError as e:
        raise SystemExit(f"n8n {metodo} {ruta} -> {e.code}: {e.read()[:300].decode(errors='replace')}")


def credenciales_deseadas() -> dict[str, dict]:
    """Clave lógica -> definición de credencial n8n (los valores salen de .env)."""
    defs = {
        "supabase": {
            "name": "LeadFlow · Supabase (secret key)",
            "type": "supabaseApi",
            "data": {"host": ENV["SUPABASE_URL"], "serviceRole": ENV["SUPABASE_SECRET_KEY"]},
        },
        "gemini": {
            "name": "LeadFlow · Google Gemini",
            "type": "googlePalmApi",
            "data": {"host": "https://generativelanguage.googleapis.com", "apiKey": ENV["GEMINI_API_KEY"]},
        },
        "smtp": {
            "name": "LeadFlow · Gmail SMTP",
            "type": "smtp",
            "data": {
                "user": ENV["GMAIL_USER"],
                "password": ENV["GMAIL_APP_PASSWORD"],
                "host": "smtp.gmail.com",
                "port": 465,
                "secure": True,
            },
        },
    }
    if ENV.get("TELEGRAM_BOT_TOKEN"):
        defs["telegram"] = {
            "name": "LeadFlow · Telegram bot",
            "type": "telegramApi",
            "data": {"accessToken": ENV["TELEGRAM_BOT_TOKEN"]},
        }
    return defs


def cargar_ids() -> dict[str, dict]:
    return json.loads(ARCHIVO_IDS.read_text(encoding="utf-8")) if ARCHIVO_IDS.exists() else {}


def crear_credenciales() -> None:
    ids = cargar_ids()
    for clave, cred in credenciales_deseadas().items():
        if clave in ids:
            print(f"= {cred['name']}: ya existe (id {ids[clave]['id']})")
            continue
        creada = api("POST", "/credentials", cred)
        ids[clave] = {"id": creada["id"], "name": creada["name"], "type": cred["type"]}
        print(f"+ {cred['name']}: creada (id {creada['id']})")
    ARCHIVO_IDS.write_text(json.dumps(ids, indent=2), encoding="utf-8")


def importar_workflow() -> None:
    # 1) Workflow de avisos de error (debe estar activo o n8n no lo ejecuta cuando falla el principal)
    id_errores = subir(RAIZ / "n8n" / "leadflow-errores.workflow.json", activar=True)
    # 2) Workflow principal, enlazado al de errores
    subir(ARCHIVO_WORKFLOW, activar=True, error_workflow=id_errores)
    print("✓ Webhook activo: POST http://localhost:5678/webhook/lead")


def subir(archivo: Path, activar: bool, error_workflow: str | None = None) -> str:
    ids = cargar_ids()
    wf = json.loads(archivo.read_text(encoding="utf-8"))
    if error_workflow:
        wf["settings"]["errorWorkflow"] = error_workflow
    # Enlaza cada nodo con la credencial real de esta instalación (el JSON del repo solo lleva marcadores).
    # Primero las creadas por este script; si falta alguna (p. ej. Google Sheets, que se autoriza con OAuth
    # desde la interfaz de n8n), se busca por tipo entre las credenciales existentes.
    por_tipo = {v["type"]: {"id": v["id"], "name": v["name"]} for v in ids.values()}
    for c in api("GET", "/credentials?limit=100").get("data", []):
        por_tipo.setdefault(c["type"], {"id": c["id"], "name": c["name"]})
    for nodo in wf["nodes"]:
        for tipo in list(nodo.get("credentials", {})):
            if tipo in por_tipo:
                nodo["credentials"][tipo] = por_tipo[tipo]
            else:
                print(f"! Sin credencial '{tipo}' para el nodo '{nodo['name']}' (configúrala en n8n)")
    cuerpo = {k: wf[k] for k in ("name", "nodes", "connections", "settings")}

    existentes = api("GET", "/workflows?limit=100").get("data", [])
    previo = next((w for w in existentes if w["name"] == wf["name"]), None)
    if previo:
        api("PUT", f"/workflows/{previo['id']}", cuerpo)
        wid = previo["id"]
        print(f"~ {wf['name']}: actualizado (id {wid})")
    else:
        wid = api("POST", "/workflows", cuerpo)["id"]
        print(f"+ {wf['name']}: creado (id {wid})")
    if activar:
        api("POST", f"/workflows/{wid}/activate")
    return wid


if __name__ == "__main__":
    accion = sys.argv[1] if len(sys.argv) > 1 else ""
    if accion == "credenciales":
        crear_credenciales()
    elif accion == "workflow":
        importar_workflow()
    else:
        print(__doc__)
