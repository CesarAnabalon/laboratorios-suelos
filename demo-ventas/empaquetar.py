"""Convierte media/*.webp en media.js para que la página abra con doble clic (WebGL no lee imágenes sueltas desde file://)."""
import base64, json, pathlib
d = pathlib.Path(__file__).resolve().parent
m = {f.stem: "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode() for f in sorted((d / "media").glob("*.webp"))}
(d / "media.js").write_text("window.MEDIA = " + json.dumps(m, indent=0) + ";\n", encoding="utf-8")
print(len(m), "imágenes")
