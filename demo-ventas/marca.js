// Todo lo que cambia de un laboratorio a otro está aquí. Marca, contacto y códigos son ficticios.
window.MARCA = {
  demo: true,                       // muestra el aviso de demo y NO envía mensajes reales. false = sitio en producción
  aviso: "Demo con marca y datos ficticios",
  verStoryboard: false,
  nombre: "Estrato",
  // Paletas sacadas de los materiales del storyboard. La primera es la que se usa; con verPaletas: true aparece el selector.
  verPaletas: false,
  paletas: [
    { nombre: "Veta",     acento: "#e2bd80", fondo: "#14130f", papel: "#ebe2cf", tono: [1.04, .98, .86] },   // cuarzo de la roca
    { nombre: "Arcilla",  acento: "#e08b55", fondo: "#17110d", papel: "#f0dfcd", tono: [1.16, .94, .78] },   // muestra de suelo
    { nombre: "Hormigón", acento: "#dcd8cd", fondo: "#121314", papel: "#e4e3de", tono: [.94, .97, .94] }     // probeta de hormigón
  ],

  whatsapp: "56900000000",
  telefono: "+56 9 0000 0000",
  correo: "contacto@estrato.example",
  direccion: "Calle Ejemplo 123, tu ciudad",

  titulo: ["Construye", "sobre certezas."],
  intro: "Ensayos de suelos, áridos, hormigón, asfaltos y acero para tu obra. Elige lo que necesitas y pide tu cotización aquí mismo.",
  apertura: { titulo: "Lo que no se ve", cursiva: "también cuesta.", texto: "Un material fuera de norma se descubre en el laboratorio o se descubre en la obra. Mejor en el laboratorio." },
  areasTitulo: { titulo: "Cinco áreas,", cursiva: "un solo laboratorio." },
  // destacados: lo que se lee durante el recorrido. ensayos: [nombre, norma], para el cotizador.
  areas: [
    { palabra: "Suelos", nombre: "Mecánica de suelos", destacados: ["Proctor modificado", "CBR", "Densidad en terreno"], ensayos: [
      ["Humedad", "NCh 1515"], ["Densidad en terreno, cono de arena", "NCh 1516"], ["Límite líquido", "NCh 1517/1"], ["Límite plástico", "NCh 1517/2"],
      ["Densidad de partículas sólidas", "NCh 1532"], ["Relación humedad/densidad, pisón de 4,5 kg (Proctor modificado)", "NCh 1534/2"], ["Razón de soporte (CBR)", "NCh 1852"],
      ["Granulometría", "MC V8 8.102.1"], ["Densidad relativa, máxima seca", "ASTM D 4253"], ["Densidad relativa, mínima seca", "ASTM D 4254"]] },
    { palabra: "Áridos", nombre: "Áridos", destacados: ["Granulometría", "Desgaste Los Ángeles", "Equivalente de arena"], ensayos: [
      ["Extracción y preparación de muestras", "NCh 164"], ["Tamizado y granulometría", "NCh 165"], ["Impurezas orgánicas en arenas", "NCh 166"], ["Densidad aparente", "NCh 1116"],
      ["Densidades y absorción de gravas", "NCh 1117"], ["Material fino menor a 0,080 mm", "NCh 1223"], ["Densidades y absorción de arenas", "NCh 1239"], ["Equivalente de arena", "NCh 1325"],
      ["Huecos", "NCh 1326"], ["Partículas desmenuzables", "NCh 1327"], ["Desgaste, máquina de Los Ángeles", "NCh 1369"], ["Coeficiente volumétrico medio de gravas", "NCh 1511"], ["Cubicidad de partículas", "MC V8 8.202.6"]] },
    { palabra: "Hormigón", nombre: "Hormigón", destacados: ["Compresión de probetas", "Cono de Abrams", "Testigos"], ensayos: [
      ["Extracción de muestra de hormigón fresco", "NCh 171"], ["Confección y curado de probetas en obra", "NCh 1017"], ["Mezclas de prueba en laboratorio", "NCh 1018"], ["Docilidad, cono de Abrams", "NCh 1019"],
      ["Compresión de probetas cúbicas y cilíndricas", "NCh 1037"], ["Tracción por flexión", "NCh 1038"], ["Tracción por hendimiento", "NCh 1170"], ["Testigos de hormigón endurecido", "NCh 1171/1"],
      ["Refrentado de probetas", "NCh 1172"], ["Densidad aparente del hormigón fresco", "NCh 1564"], ["Tiempo de fraguado", "NCh 2183"], ["Contenido de aire", "NCh 2184"]] },
    { palabra: "Asfaltos", nombre: "Asfaltos", destacados: ["Contenido de asfalto", "Densidad de mezclas", "Espesor"], ensayos: [
      ["Muestreo de mezclas", "MC V8 8.302.27"], ["Granulometría de agregados extraídos", "MC V8 8.302.28"], ["Densidad real de mezclas compactadas", "MC V8 8.302.38"],
      ["Contenido de asfalto por ignición", "MC V8 8.302.56"], ["Espesor de mezclas compactadas", "ASTM D3549"], ["Extracción de testigos", "NCh 1171/1"]] },
    { palabra: "Acero", nombre: "Aceros", destacados: ["Tracción de pernos de anclaje"], ensayos: [["Tracción de pernos de anclaje", "Procedimiento interno"]] }
  ],
  // Atajos del cotizador: [obra, [índice de área, índices de ensayos]]. Selección sugerida, a validar por el laboratorio.
  obras: [
    ["un relleno", [0, [0, 1, 5, 6]]],
    ["un radier", [2, [0, 1, 3, 4]]],
    ["un pavimento", [3, [0, 2, 3, 4]]],
    ["una mezcla", [1, [1, 2, 5, 10]]]
  ],
  analisis: { titulo: "Resultados que", cursiva: "se sostienen.", texto: "Cada número se puede seguir hasta su muestra, su método y su instrumento." },
  obra: { titulo: "Decide", cursiva: "con datos.", texto: "Acepta, corrige o rechaza un material antes de seguir construyendo sobre él." },
  cierre: { titulo: "¿Qué vas a", cursiva: "construir?", texto: "Elige los ensayos y arma tu solicitud aquí mismo." },
  acreditacion: [["LE 0001", "Mecánica de suelos"], ["LE 0002", "Hormigón y áridos"], ["LE 0003", "Mezclas asfálticas"]],
  acreditacionNota: "Códigos de ejemplo. Aquí va la acreditación real del laboratorio, con un enlace al registro oficial.",
  acreditacionFuente: ""            // dirección del registro oficial; vacío = sin enlace
};
