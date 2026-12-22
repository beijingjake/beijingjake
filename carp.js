/* Beijing Jake's carp: the dragon, before the Dragon Gate. The same drawing is used on the covers, along the progress bar and in the game.
   鲤鱼跃龙门 lǐyú yuè lóngmén: the carp that leaps the falls at the Dragon Gate becomes a dragon */
(function () {
  "use strict";
  if (window.BJCarp) return;
  /* parts, back to front, on a 200 × 116 drawing facing right. pivot = where a moving part turns */
  const INK = "#0f1e46", PARTS = [
    { id: "tail", pivot: [54, 58], fill: "#5dbfa6", d: "M58 50C44 44 26 24 5 15C9 32 14 45 23 57C13 69 7 84 3 101C25 95 45 77 58 66Z", lines: ["M44 53C34 46 24 37 16 29", "M44 63C33 71 23 81 15 90", "M46 58L30 58"] },
    { id: "dorsal", pivot: [104, 28], fill: "#5dbfa6", d: "M140 26C130 9 105 -1 82 3C90 12 88 22 78 33C98 27 120 24 140 26Z", lines: ["M126 20C119 13 110 9 101 8", "M112 22C106 16 99 13 93 11"] },
    { id: "pelvic", pivot: [86, 88], fill: "#5dbfa6", d: "M98 88C92 101 80 109 66 111C67 100 71 91 79 82Z", lines: ["M86 92C82 98 77 102 73 104"] },
    { id: "body", fill: "#fdf1de", d: "M191 65C186 41 149 20 108 22C82 24 62 40 47 57C62 76 88 96 121 96C159 96 185 87 191 65Z" },
    { id: "patch1", fill: "#f0634a", clip: true, d: "M154 20C142 24 128 32 126 44C124 56 108 58 100 50C92 42 96 28 108 14Z" },
    { id: "patch2", fill: "#f0634a", clip: true, d: "M88 14C84 30 86 42 78 52C70 62 56 62 40 58L48 26Z" },
    { id: "patch3", fill: "#fbc97a", clip: true, d: "M84 100C90 88 104 82 118 86C130 90 140 96 144 102Z" },
    { id: "scales", stroke: "#0f1e46", width: 2.6, alpha: .22, d: "M92 62C96 68 96 74 91 79M106 66C110 72 110 78 105 83M78 58C82 63 82 68 78 72M120 62C124 68 124 74 119 79" },
    { id: "gill", stroke: INK, width: 4.2, d: "M141 42C131 55 131 72 141 85" },
    { id: "fin", pivot: [128, 72], fill: "#5dbfa6", d: "M137 70C130 88 113 101 94 103C98 91 107 78 121 68Z", lines: ["M126 78C119 87 111 93 104 96"] },
    { id: "horn2", fill: "#fbc97a", w: 4.4, d: "M152 30C154 19 149 8 140 1C136 13 137 23 141 29Z" },
    { id: "horn", fill: "#fbc97a", w: 4.4, d: "M168 38C171 25 167 12 157 4C152 16 152 28 155 34Z" },
    { id: "eyew", fill: "#ffffff", w: 3.4, d: "M160 44A9.6 9.6 0 1 0 160.1 44Z" },
    { id: "pupil", fill: INK, bare: true, d: "M162.6 48.4A5.9 5.9 0 1 0 162.7 48.4Z" },
    { id: "glint", fill: "#ffffff", bare: true, d: "M165.4 49.4A2.2 2.2 0 1 0 165.5 49.4Z" },
    { id: "brow", stroke: INK, width: 5, d: "M147 46C152 40 162 40 172 47" },
    { id: "mouth", stroke: INK, width: 4.2, d: "M188 71C182 79 171 81 161 76" },
    { id: "fang", fill: "#ffffff", w: 2.4, d: "M176 78.5L173 87L167 78.5Z" },
    { id: "whisk1", whisker: true, pivot: [185, 76], d: "M185 76C196 80 201 92 195 105" },
    { id: "whisk2", whisker: true, pivot: [160, 84], d: "M160 83C163 94 159 105 149 111" }
  ];
  const NS = "http://www.w3.org/2000/svg", mk = (t, a, k) => { const e = document.createElementNS(NS, t); Object.keys(a || {}).forEach(n => e.setAttribute(n, a[n])); (k || []).forEach(c => e.appendChild(c)); return e; };
  let nth = 0;
  function svg(cls) {
    const id = "carp" + (++nth), s = mk("svg", { viewBox: "-4 -8 214 128", class: "carp art" + (cls ? " " + cls : ""), "aria-hidden": "true" }), body = PARTS.find(p => p.id === "body");
    s.appendChild(mk("clipPath", { id }, [mk("path", { d: body.d })]));
    PARTS.forEach(p => {
      const g = mk("g", { class: "carp-" + p.id }); if (p.pivot) g.style.transformOrigin = p.pivot[0] + "px " + p.pivot[1] + "px";
      if (p.whisker) g.append(mk("path", { d: p.d, fill: "none", stroke: INK, "stroke-width": 7.4, "stroke-linecap": "round" }), mk("path", { d: p.d, fill: "none", stroke: "#fdf1de", "stroke-width": 2.6, "stroke-linecap": "round" }));
      else if (p.stroke) g.appendChild(mk("path", { d: p.d, fill: "none", stroke: p.stroke, "stroke-width": p.width, "stroke-linecap": "round", opacity: p.alpha || 1 }));
      else if (p.clip) g.appendChild(mk("path", { d: p.d, fill: p.fill, "clip-path": "url(#" + id + ")" }));
      else { g.appendChild(mk("path", { d: p.d, fill: p.fill, stroke: p.bare ? "none" : INK, "stroke-width": p.w || 5.6, "stroke-linejoin": "round", "stroke-linecap": "round" })); (p.lines || []).forEach(l => g.appendChild(mk("path", { d: l, fill: "none", stroke: INK, "stroke-width": 2.8, "stroke-linecap": "round", opacity: .55 }))); }
      s.appendChild(g);
    });
    s.appendChild(mk("path", { d: body.d, fill: "none", stroke: INK, "stroke-width": 5.6, "stroke-linejoin": "round", class: "carp-rim" }));
    /* the outline goes over the patches but under the face and the near fin */
    const rim = s.lastChild, gill = s.querySelector(".carp-scales"); s.insertBefore(rim, gill);
    return s;
  }
  window.BJCarp = { PARTS, INK, svg };
})();
