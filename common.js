// Datos compartidos entre la app y la escena 3D
export const SHAPES={cubo:"Cubo",alta:"Alta",plana:"Plana",sombrerera:"Sombrerera"};
export const MATS={terciopelo:"Mate",ceramica:"Brillante",laton:"Metalizado",holografico:"Holográfico",estampado:"Estampado",vidrio:"Vidrio"};
export const COLORS={pino:["Pino","#1f6b4a"],lacre:["Lacre","#b3261e"],marfil:["Marfil","#efe6cf"],tinta:["Azul tinta","#1f3a7a"],ciruela:["Ciruela","#6b2245"],mostaza:["Mostaza","#d6a21e"],salvia:["Salvia","#8fae8c"],carbon:["Carbón","#2b2b2e"],morado:["Morado","#6a3fb5"],rosado:["Rosa","#ef8fb1"],cian:["Cian","#2bb3c9"],lavanda:["Lavanda","#b6a4e6"]};
export const RIBS={laton:["Latón","#d8b04a"],plata:["Plata","#c9ccd1"],marfil:["Marfil","#f5eedb"],rosado:["Rosa","#f2a7c0"],lacre:["Lacre","#c0392b"],pino:["Pino","#1f6b4a"],carbon:["Carbón","#2b2b2e"]};

export function describe(g){
  return `${({cubo:"Caja",alta:"Caja alta",plana:"Caja plana",sombrerera:"Sombrerera"})[g.shape]||"Caja"} ${({ceramica:"brillante",vidrio:"de vidrio",laton:"metalizada",terciopelo:"mate",holografico:"holográfica",estampado:"estampada"})[g.mat]||""} color ${(COLORS[g.color]?.[0]||"").toLowerCase()}, lazo ${(RIBS[g.ribbon]?.[0]||"").toLowerCase()}`;
}

export const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16);const r=n>>16,g=n>>8&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));return"#"+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,"0")).join("")};

// Personalización del árbol
export const STYLE_OPTS={
  tree:{label:"Árbol",opts:{verde:"Verde",nevado:"Nevado",azul:"Abeto azul",blanco:"Blanco",rosa:"Rosa",dorado:"Dorado"}},
  orn:{label:"Bolas",opts:{clasico:"Clásicas",plata:"Plata y azul",pastel:"Pastel",multicolor:"Multicolor",dorado:"Doradas"}},
  lights:{label:"Luces",opts:{calidas:"Cálidas",blancas:"Blancas",multicolor:"De colores",ninguna:"Sin luces"}},
  top:{label:"Punta",opts:{estrella:"Estrella",corazon:"Corazón",copo:"Copo de nieve",lazo:"Lazo"}},
  garland:{label:"Guirnalda",opts:{dorada:"Dorada",plateada:"Plateada",roja:"Roja",ninguna:"Sin guirnalda"}},
  ground:{label:"Suelo",opts:{nieve:"Nieve",madera:"Madera",alfombra:"Alfombra"}},
  sky:{label:"Ambiente",opts:{noche:"Bosque de noche",medianoche:"Medianoche azul",atardecer:"Atardecer",dia:"Día nevado"}},
  snow:{label:"Nieve cayendo",opts:{si:"Sí",no:"No"}}
};
export const DEFAULT_STYLE={tree:"verde",orn:"clasico",lights:"calidas",top:"estrella",garland:"dorada",ground:"nieve",sky:"noche",snow:"si"};
export function fullStyle(s){const r={...DEFAULT_STYLE};for(const k in STYLE_OPTS)if(s&&s[k] in STYLE_OPTS[k].opts)r[k]=s[k];return r}

// Colores de la página según el ambiente
export const SKIES={
  noche:{bg:"#0d1f18",bg2:"#244a3a",ink:"#f6f1e4",soft:"#c9d6cc",hi:"#f2b84b",line:"rgba(255,255,255,.28)",chip:"rgba(255,255,255,.09)",fog:0x0f241b},
  medianoche:{bg:"#0a1226",bg2:"#22386b",ink:"#eef2ff",soft:"#bcc7e2",hi:"#f5c96a",line:"rgba(255,255,255,.28)",chip:"rgba(255,255,255,.09)",fog:0x0d1832},
  atardecer:{bg:"#2b1531",bg2:"#a8513e",ink:"#fff4ec",soft:"#f3d2c2",hi:"#ffd27a",line:"rgba(255,255,255,.32)",chip:"rgba(255,255,255,.12)",fog:0x3b1d33},
  dia:{bg:"#a9c8d8",bg2:"#f2f8fb",ink:"#14302a",soft:"#36544c",hi:"#8a4f00",line:"rgba(20,48,42,.3)",chip:"rgba(20,48,42,.08)",fog:0xd6e6ee}
};

export const TREE_COLORS={verde:"#1f6642",nevado:"#1d5c3c",azul:"#2f5f6b",blanco:"#e6ecea",rosa:"#eea2bd",dorado:"#c99a2e"};
export const ORN_COLORS={clasico:["#c9302c","#f2b84b","#d6d9de","#b3261e"],plata:["#d6d9de","#2f6fb0","#f4f6fa","#7fa7d9"],pastel:["#f4b6c8","#b6e3d4","#cbbcf0","#b8d8f4","#f7e3b0"],multicolor:["#d93b3b","#2f6fb0","#2e9e5b","#f2c230","#8a4fd0","#f07f2a"],dorado:["#e2b43c","#f1d58a","#b7822e","#fff1c8"]};
export const LIGHT_COLORS={calidas:["#ffd88a"],blancas:["#dfeaff"],multicolor:["#ff5a5a","#5ab0ff","#6bff8a","#ffd34d","#d77bff"],ninguna:[]};
export const GARLAND_COLORS={dorada:["#e7c15a",1,.3],plateada:["#dfe3e8",1,.25],roja:["#c0392b",.3,.4]};
export const TOP_LIGHT={estrella:"#ffd27a",corazon:"#ff8fb0",copo:"#cfe8ff",lazo:"#ff9a7a"};
