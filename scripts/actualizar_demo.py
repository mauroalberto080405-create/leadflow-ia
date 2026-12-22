"""
Mueve los leads ficticios para que el más reciente sea de hoy y el gráfico del panel no salga vacío.

    python scripts/actualizar_demo.py

Solo toca los contactos de prueba (alias +leadNNN de tu Gmail) y conserva la separación entre días.
"""

import json
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
LIMA = timezone(timedelta(hours=-5))
ENV = {
    m[1]: m[2].split(" #")[0].strip()
    for m in (
        re.match(r"([A-Z0-9_]+)=(.*)", linea)
        for linea in (Path(__file__).resolve().parent.parent / ".env").read_text(encoding="utf-8").splitlines()
    )
    if m
}


def api(metodo: str, ruta: str, cuerpo: dict | None = None):
    req = urllib.request.Request(
        f"{ENV['SUPABASE_URL']}/rest/v1/{ruta}",
        method=metodo,
        data=json.dumps(cuerpo).encode() if cuerpo else None,
        headers={"apikey": ENV["SUPABASE_SECRET_KEY"], "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=20) as r:
        texto = r.read()
        return json.loads(texto) if texto else None


def main() -> None:
    usuario, dominio = ENV["GMAIL_USER"].split("@")
    patron = urllib.parse.quote(f"{usuario}+lead*@{dominio}", safe="*")
    leads = api("GET", f"leads?select=id,creado_en,historial_estados(id,cambiado_en)&email=like.{patron}")
    if not leads:
        sys.exit("No hay leads de prueba.")

    ahora = datetime.now(LIMA)
    fecha = lambda texto: datetime.fromisoformat(texto).astimezone(LIMA)
    dias = (ahora.date() - max(fecha(x["creado_en"]) for x in leads).date()).days
    if dias <= 0:
        sys.exit("Las fechas ya están al día.")

    futuros = 0
    for lead in leads:
        creado = fecha(lead["creado_en"]) + timedelta(days=dias)
        if creado > ahora:  # hoy, pero a una hora que aún no llega
            futuros += 1
            creado = ahora - timedelta(minutes=25 * futuros)
        api("PATCH", f"leads?id=eq.{lead['id']}", {"creado_en": creado.isoformat()})
        for cambio in lead["historial_estados"]:
            nuevo = max(creado, min(ahora, fecha(cambio["cambiado_en"]) + timedelta(days=dias)))
            api("PATCH", f"historial_estados?id=eq.{cambio['id']}", {"cambiado_en": nuevo.isoformat()})
    print(f"{len(leads)} leads movidos {dias} días. El más reciente es de hoy.")


if __name__ == "__main__":
    main()
