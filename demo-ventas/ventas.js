// Cotizador: elige ensayos, arma el mensaje y lo abre en WhatsApp o correo (en modo demo solo lo muestra).
{
const M = window.MARCA, $ = s => document.querySelector(s);
const el = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h); return e; };
const elegidos = new Set();                              // "área-ensayo"
const sinTilde = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
let area = 0;

const tabs = M.areas.map((a, i) => { const b = el("button", { type: "button" }, el("img", { src: MEDIA["muestra-" + (i + 1)], alt: "", width: 500, height: 320 }), el("span", { textContent: a.nombre })); b.onclick = () => { area = i; $("#busca").value = ""; pintar(); }; return b; });
$("#tabs").append(...tabs);
const obras = M.obras.map(([n, [a, ids]]) => {
  const b = el("button", { type: "button", textContent: n }); b.claves = ids.map(i => a + "-" + i);
  b.onclick = () => { const puesto = b.claves.every(c => elegidos.has(c)); b.claves.forEach(c => puesto ? elegidos.delete(c) : elegidos.add(c)); area = a; $("#busca").value = ""; pintar(); };
  return b;
});
$("#obras").append(...obras);

function pintar() {
  const q = sinTilde($("#busca").value.trim()), filas = [];
  M.areas.forEach((a, i) => a.ensayos.forEach(([n, norma], k) => { if (q ? sinTilde(`${n} ${norma} ${a.nombre}`).includes(q) : i === area) filas.push([i + "-" + k, n, norma]); }));
  $("#lista").replaceChildren(...(filas.length ? filas.map(([c, n, norma]) => {
    const x = el("input", { type: "checkbox", id: "e" + c, checked: elegidos.has(c) });
    x.onchange = () => { x.checked ? elegidos.add(c) : elegidos.delete(c); resumen(); };
    return el("label", { htmlFor: x.id }, x, el("span", { textContent: n }), el("span", { textContent: norma }));
  }) : [el("p", { textContent: "No aparece en la lista. Escríbelo en tu mensaje y el laboratorio te responde." })]));
  $("#cual").textContent = q ? "Resultados" : M.areas[area].nombre;
  tabs.forEach((b, i) => b.setAttribute("aria-pressed", !q && i === area));
  const f = $("#tabs"), t = tabs[area]; f.scrollTo({ left: t.offsetLeft - (f.clientWidth - t.offsetWidth) / 2, behavior: "smooth" });
  resumen();
}
const lista = () => [...elegidos].sort().map(c => { const [a, k] = c.split("-"); return M.areas[a].ensayos[k]; });
function resumen() {
  const l = lista();
  $("#elegidos").replaceChildren(...(l.length ? l.map(([n]) => el("li", { textContent: n })) : [el("li", { textContent: "Aún no eliges ensayos. También puedes pedir orientación." })]));
  tabs.forEach((b, i) => { const n = [...elegidos].filter(c => c.startsWith(i + "-")).length; b.dataset.n = n || ""; });
  $("#resumen").textContent = l.length === 1 ? "1 ensayo elegido. Ver ficha" : `${l.length} ensayos elegidos. Ver ficha`; $("#resumen").hidden = !l.length;
  obras.forEach(b => b.setAttribute("aria-pressed", b.claves.every(c => elegidos.has(c))));
  $("#previa").hidden = true;
}
$("#tabs").style.position = "relative";
$("#busca").oninput = pintar;

function mostrar(texto) { $("#previa pre").textContent = texto; $("#previa").hidden = false; $("#previa").scrollIntoView({ block: "nearest" }); }
$("#pedido").onsubmit = e => {
  e.preventDefault();
  const l = lista(), nom = $("#fnombre").value.trim(), obra = $("#fobra").value.trim();
  const t = [`Hola${nom ? ", soy " + nom : ""}.`, l.length ? "Quiero cotizar estos ensayos:" : "Necesito orientación para elegir ensayos.", ...l.map(([n, c]) => `- ${n} (${c})`), obra && `Obra: ${obra}`].filter(Boolean).join("\n");
  if (M.demo) return mostrar(t);
  if (e.submitter?.value === "mail") location.href = `mailto:${M.correo}?subject=${encodeURIComponent("Solicitud de cotización")}&body=${encodeURIComponent(t)}`;
  else open(`https://wa.me/${M.whatsapp}?text=${encodeURIComponent(t)}`, "_blank", "noopener");
};
for (const a of document.querySelectorAll("[data-wa]")) {
  if (M.demo) { a.href = "#pedido"; a.addEventListener("click", () => mostrar(a.dataset.wa)); }
  else { a.href = `https://wa.me/${M.whatsapp}?text=${encodeURIComponent(a.dataset.wa)}`; a.target = "_blank"; a.rel = "noopener"; }
}
document.addEventListener("click", e => { const a = e.target.closest("[data-area]"); if (a) { area = +a.dataset.area; $("#busca").value = ""; pintar(); } });

$("#les").append(...M.acreditacion.map(([c, n]) => el("div", {}, el("strong", { textContent: c }), el("span", { textContent: n }))));
$("#nota").textContent = M.acreditacionNota;
M.acreditacionFuente ? $("#inn").href = M.acreditacionFuente : $("#inn").parentNode.remove();
$("#pie").textContent = M.demo ? M.aviso : M.nombre;
$("#datos").append(...[["Teléfono y WhatsApp", M.telefono], ["Correo", M.correo], ["Dirección", M.direccion]].map(([a, b]) => el("div", {}, el("dt", { textContent: a }), el("dd", { textContent: b }))));

$("#respaldo").style.setProperty("--roca", `url(${MEDIA.macro})`);
new IntersectionObserver(([e]) => document.documentElement.classList.toggle("enFicha", e.isIntersecting || e.boundingClientRect.top < 0)).observe($("#pedido"));
const fuera = () => document.documentElement.classList.toggle("fuera", $("#ventas").getBoundingClientRect().top < 90);
addEventListener("scroll", fuera, { passive: true }); fuera(); pintar();
}
