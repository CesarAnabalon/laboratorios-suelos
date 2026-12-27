// Guion de cámara: cada fila es un plano del storyboard.
// p: punto del scroll (0 a 1) · pos: cámara · ver: a qué mira
// enc: desplaza el sujeto en pantalla [x,y] para dejar aire al texto · encM: lo mismo en vertical
// ancho: lo mínimo que debe verse en vertical (la cámara retrocede si no cabe)
window.X = [-1.45, -0.53, 0.39, 1.31, 2.23];           // posición de cada muestra
const plano = i => ({ p: .425 + i * .052, cuadro: 3, pos: [X[i] + .16, -.2, 2.95], ver: [X[i], -.44, 1.3], enc: [.2, -.12], encM: [0, .16], ancho: .98 });
window.PLANOS = [
  { p: 0,    cuadro: 1, pos: [.42, .02, 3.45], ver: [.42, -.05, 0],   enc: [.2, -.04],  encM: [0, .06],  ancho: 1.8 },
  { p: .07,  cuadro: 1, pos: [.62, .06, 3.0],  ver: [.4, -.06, 0],    enc: [.22, -.02], encM: [0, .1],   ancho: 1.8 },
  { p: .16,  cuadro: 2, pos: [-.05, .0, 2.7],  ver: [.34, -.12, 0],   enc: [.42, 0],    encM: [0, .22],  ancho: 1.5 },
  { p: .235, cuadro: 2, pos: [.3, -.02, 2.95], ver: [.36, -.13, 0],  enc: [.4, 0],     encM: [0, .22],  ancho: 1.7 },
  { p: .33,  cuadro: 3, pos: [.4, .75, 5.5],   ver: [.4, -.3, .7],    enc: [0, -.16],   encM: [0, .08], ancho: 5 },
  { p: .37,  cuadro: 3, pos: [.1, .5, 5.0],    ver: [.25, -.36, .9],  enc: [0, -.16],   encM: [0, .08], ancho: 4.4 },
  plano(0), plano(1), plano(2), plano(3), plano(4),
  { p: .69,  cuadro: 4, pos: [.6, .05, 2.6],   ver: [.3, -.2, 0],     enc: [0, 0],      encM: [0, .1],   ancho: 1 },
  { p: .73,  cuadro: 4, pos: [.29, -.16, .3],  ver: [.29, -.12, -3],  enc: [0, 0],      encM: [0, .1],   ancho: 0 },
  { p: .775, cuadro: 4, pos: [.3, -.02, -.75], ver: [.29, 0, -3.2],   enc: [-.52, 0],    encM: [0, .26],  ancho: 0 },
  { p: .82,  cuadro: 4, pos: [.4, 0, -1.05],   ver: [.32, 0, -3.2],   enc: [-.52, 0],    encM: [0, .26],  ancho: 0 },
  { p: .885, cuadro: 5, pos: [4.3, .95, 1.3],  ver: [6, -.02, -3.2],  enc: [.36, 0],    encM: [0, .3],   ancho: 2.3 },
  { p: .94,  cuadro: 5, pos: [7.3, .8, .6],    ver: [6, .06, -3.2],   enc: [.36, 0],    encM: [0, .3],   ancho: 2.3 },
  { p: 1,    cuadro: 6, pos: [6.0, -.03, -1.95],ver: [6, -.03, -3.2],   enc: [.68, 0],    encM: [0, 0],    ancho: 0 }
];
