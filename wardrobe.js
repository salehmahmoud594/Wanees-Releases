/* منقول كما هو من مشروع ونيس: src/renderer/widget/wardrobe.js — إكسسوارات ونيس لكل وضعية. */
/* Pose-aware wardrobe overlays in the 360x360 square sprite plane.
   Each pose defines its own perspective-matched SVG geometry for glasses,
   beanie hat, and scarf so accessories hug the face, head, and neck cleanly.
   Moving floor exercises omit face attachments, and prayer/minimal views hide
   all accessories to respect D01 visual rules. */
(() => {
  const CLOSED_EYES = {
    work: '<g transform="translate(210 68)" stroke="#f0ac72" stroke-width="5.5" stroke-linecap="round"><path d="M-11 0h7M4 0h8"/><g stroke="#4b2d28" stroke-width="1.4"><path d="M-11 0h7M4 0h8"/></g></g>',
    study:
      '<g transform="translate(217 63)" stroke="#f0ac72" stroke-width="5.5" stroke-linecap="round"><path d="M-4 0h8"/><g stroke="#4b2d28" stroke-width="1.4"><path d="M-4 0h8"/></g></g>',
    meeting:
      '<g transform="translate(213 58)" stroke="#f0ac72" stroke-width="5.5" stroke-linecap="round"><path d="M-12 0h8M5 0h8"/><g stroke="#4b2d28" stroke-width="1.4"><path d="M-12 0h8M5 0h8"/></g></g>',
    coffee:
      '<g transform="translate(185 45)" stroke="#f0ac72" stroke-width="4.8" stroke-linecap="round"><path d="M-9 0h6M4 0h6"/><g stroke="#4b2d28" stroke-width="1.2"><path d="M-9 0h6M4 0h6"/></g></g>',
    'walk-sign':
      '<g transform="translate(194 85)" stroke="#f0ac72" stroke-width="5.2" stroke-linecap="round"><path d="M-11 0h7M5 0h7"/><g stroke="#4b2d28" stroke-width="1.4"><path d="M-11 0h7M5 0h7"/></g></g>',
    portrait:
      '<g transform="translate(186 177)" stroke="#f0ac72" stroke-width="14" stroke-linecap="round"><path d="M-48 0h26M22 0h26"/><g stroke="#4b2d28" stroke-width="4"><path d="M-48 0h26M22 0h26"/></g></g>',
  };

  const OUTFIT_BY_POSE = {
    work: {
      glasses:
        '<g stroke="#172739" stroke-width="2.1" stroke-linejoin="round" fill="#9ce0f82e">' +
        '<rect x="197" y="62.5" width="11" height="10.5" rx="3.5"/>' +
        '<rect x="213" y="62.5" width="13.5" height="11" rx="3.8"/>' +
        '<path d="M208 66Q210.5 64 213 66M226.5 66L244 64.5" fill="none" stroke-linecap="round"/>' +
        '<path stroke="#fff9" stroke-width="1.1" stroke-linecap="round" d="M199.5 67l3-3M216 67l3.5-3.5" fill="none"/>' +
        '</g>',
      hat:
        '<g stroke="#1d3045" stroke-width="2" stroke-linejoin="round">' +
        '<path fill="#3b6381" d="M194 49Q194 25 220 22Q248 22 248 62L244 64Q242 54 236 52L194 50Z"/>' +
        '<path fill="#5888a0" d="M193 46Q219 42 247 50L246 58Q219 50 193 53Z"/>' +
        '<circle cx="222" cy="20" r="6" fill="#ffb564"/>' +
        '<path stroke="#98bbcb" stroke-width="1.6" fill="none" stroke-linecap="round" d="M206 42Q208 31 215 27M218 42Q219 32 222 27M231 44Q232 34 229 28"/>' +
        '<rect x="204" y="45" width="8.5" height="6.5" rx="1.5" fill="#ffd092"/>' +
        '</g>',
      scarf:
        '<g fill="#197b75" stroke="#123f3c" stroke-width="1.9" stroke-linejoin="round">' +
        '<path d="M203 106L201 132L215 133L217 107Z"/>' +
        '<path d="M197 98Q213 109 239 91L241 103Q215 120 196 109Z"/>' +
        '<path stroke="#88dbbd" stroke-width="1.6" fill="none" stroke-linecap="round" d="M202 126L215 127M202 120L216 121M198 104Q214 114 239 97"/>' +
        '</g>',
    },
    study: {
      glasses:
        '<g stroke="#172739" stroke-width="2.1" stroke-linejoin="round" fill="#9ce0f82e">' +
        '<path d="M209 59Q214 56.5 220 58Q222.5 61 221 66Q216 68.5 210 66.5Q207.5 63 209 59Z"/>' +
        '<path d="M208.5 64L206.5 65.5M221.5 61L247 57.5" fill="none" stroke-linecap="round"/>' +
        '<path stroke="#fff9" stroke-width="1.1" stroke-linecap="round" d="M211.5 63l3.5-3.5" fill="none"/>' +
        '</g>',
      hat:
        '<g stroke="#1d3045" stroke-width="2" stroke-linejoin="round">' +
        '<path fill="#3b6381" d="M210 41Q209 18 235 14Q261 14 262 40Q263 51 257 59Q252 62 248 54Q230 43 210 42Z"/>' +
        '<path fill="#5888a0" d="M209 36Q234 34 261 48Q259 55 256 59Q232 45 208 44Z"/>' +
        '<circle cx="241" cy="14" r="5.6" fill="#ffb564"/>' +
        '<path stroke="#98bbcb" stroke-width="1.6" fill="none" stroke-linecap="round" d="M222 33Q224 23 231 19M235 36Q237 26 240 20M248 42Q251 32 248 22"/>' +
        '<rect x="219" y="36" width="8.5" height="6.5" rx="1.5" fill="#ffd092" transform="rotate(14 223 39)"/>' +
        '</g>',
      scarf:
        '<g fill="#197b75" stroke="#123f3c" stroke-width="1.9" stroke-linejoin="round">' +
        '<path d="M231 103L228 128L241 127L242 102Z"/>' +
        '<path d="M226 93Q242 90 259 71L263 86Q246 105 227 107Z"/>' +
        '<path stroke="#88dbbd" stroke-width="1.6" fill="none" stroke-linecap="round" d="M229 122L241 121M230 116L241 115M227 100Q244 97 260 79"/>' +
        '</g>',
    },
    meeting: {
      glasses:
        '<g stroke="#172739" stroke-width="2.1" stroke-linejoin="round" fill="#9ce0f82e">' +
        '<rect x="198.5" y="52.5" width="12" height="11.5" rx="3.8"/>' +
        '<rect x="216.5" y="52.5" width="13.5" height="12" rx="4"/>' +
        '<path d="M210.5 57Q213.5 55 216.5 57M230 56.5L241 54.5" fill="none" stroke-linecap="round"/>' +
        '<path stroke="#fff9" stroke-width="1.1" stroke-linecap="round" d="M201 57l3.5-3.2M219.5 57l3.8-3.4" fill="none"/>' +
        '</g>',
      hat:
        '<g stroke="#1d3045" stroke-width="2" stroke-linejoin="round">' +
        '<path fill="#3b6381" d="M196 42Q196 17 221 14Q246 16 246 43Z"/>' +
        '<path fill="#5888a0" d="M194 38Q221 34 247 39L246 47Q221 42 194 46Z"/>' +
        '<circle cx="222" cy="13" r="6" fill="#ffb564"/>' +
        '<path stroke="#98bbcb" stroke-width="1.6" fill="none" stroke-linecap="round" d="M208 35Q210 24 216 20M221 34Q222 24 223 19M233 35Q233 25 229 20"/>' +
        '<rect x="206" y="38" width="9" height="6.5" rx="1.5" fill="#ffd092"/>' +
        '</g>',
      scarf:
        '<g fill="#197b75" stroke="#123f3c" stroke-width="1.9" stroke-linejoin="round">' +
        '<path d="M202 103L200 129L214 130L216 104Z"/>' +
        '<path d="M196 92Q214 103 240 88L242 100Q215 115 196 104Z"/>' +
        '<path stroke="#88dbbd" stroke-width="1.6" fill="none" stroke-linecap="round" d="M201 123L214 124M201 117L215 118M197 98Q214 109 240 94"/>' +
        '</g>',
    },
    coffee: {
      glasses:
        '<g stroke="#172739" stroke-width="1.45" stroke-linejoin="round" fill="#9ce0f822">' +
        '<rect x="171.5" y="45" width="10.5" height="7" rx="2.6"/>' +
        '<rect x="187" y="45" width="10.5" height="7" rx="2.6"/>' +
        '<path d="M182 47.5Q184.5 46.2 187 47.5M171.5 46.8L166.5 46.2M197.5 46.8L202.5 46.2" fill="none" stroke-linecap="round"/>' +
        '<path stroke="#fff8" stroke-width="0.8" stroke-linecap="round" d="M173.5 49.5l2.2-2.2M189 49.5l2.2-2.2" fill="none"/>' +
        '</g>',
      hat:
        '<g stroke="#1d3045" stroke-width="1.8" stroke-linejoin="round">' +
        '<path fill="#3b6381" d="M167 33Q167 14 185 12Q203 14 203 33Z"/>' +
        '<path fill="#5888a0" d="M165.5 30Q185 27 204.5 30L203.5 36.5Q185 33.5 166 36.5Z"/>' +
        '<circle cx="185" cy="10" r="4.8" fill="#ffb564"/>' +
        '<path stroke="#98bbcb" stroke-width="1.4" fill="none" stroke-linecap="round" d="M176 28Q177 19 181 16M185 27L185 16M194 28Q193 19 189 16"/>' +
        '<rect x="175" y="30" width="7" height="5" rx="1.2" fill="#ffd092"/>' +
        '</g>',
      scarf:
        '<g fill="#197b75" stroke="#123f3c" stroke-width="1.7" stroke-linejoin="round">' +
        '<path d="M175 79L173 99L183 100L184 80Z"/>' +
        '<path d="M169 70Q185 79 201 70L201 79Q185 88 169 79Z"/>' +
        '<path stroke="#88dbbd" stroke-width="1.3" fill="none" stroke-linecap="round" d="M174 94L183 95M174 89L183.5 90M170 75Q185 83 200 75"/>' +
        '</g>',
    },
    'walk-sign': {
      glasses:
        '<g stroke="#172739" stroke-width="1.55" stroke-linejoin="round" fill="#9ce0f822">' +
        '<rect x="179.5" y="84" width="11" height="7.5" rx="2.8"/>' +
        '<rect x="196.5" y="84" width="12.5" height="7.8" rx="2.8"/>' +
        '<path d="M190.5 86.8Q193.5 85.4 196.5 86.8M209 86.6L222.5 85.8" fill="none" stroke-linecap="round"/>' +
        '<path stroke="#fff8" stroke-width="0.9" stroke-linecap="round" d="M181.8 89l2.4-2.4M199 89l2.8-2.6" fill="none"/>' +
        '</g>',
      hat:
        '<g stroke="#1d3045" stroke-width="2" stroke-linejoin="round">' +
        '<path fill="#3b6381" d="M177 67Q177 45 201 43Q226 44 226 70L222 72Q218 65 212 65L177 68Z"/>' +
        '<path fill="#5888a0" d="M176 63Q201 60 227 65L225 73Q201 68 176 70Z"/>' +
        '<circle cx="202" cy="41" r="5.6" fill="#ffb564"/>' +
        '<path stroke="#98bbcb" stroke-width="1.5" fill="none" stroke-linecap="round" d="M188 60Q190 50 196 47M201 60L202 47M213 61Q213 52 208 48"/>' +
        '<rect x="187" y="62.5" width="8" height="6" rx="1.4" fill="#ffd092"/>' +
        '</g>',
      scarf:
        '<g fill="#197b75" stroke="#123f3c" stroke-width="1.8" stroke-linejoin="round">' +
        '<path d="M186 123L183 147L196 148L198 124Z"/>' +
        '<path d="M179 114Q197 124 221 112L222 123Q197 135 179 124Z"/>' +
        '<path stroke="#88dbbd" stroke-width="1.5" fill="none" stroke-linecap="round" d="M184 141L196 142M184.5 135L197 136M180 119Q197 129 221 118"/>' +
        '</g>',
    },
    portrait: {
      glasses:
        '<g stroke="#172739" stroke-width="4.6" stroke-linejoin="round" fill="#9ce0f822">' +
        '<rect x="120" y="164" width="53" height="31" rx="10"/>' +
        '<rect x="202" y="165" width="53" height="31" rx="10"/>' +
        '<path d="M173 175Q187.5 169 202 175.5M120 172L102 167M255 173L270 171" fill="none" stroke-linecap="round"/>' +
        '<path stroke="#fff8" stroke-width="2.6" stroke-linecap="round" d="M130 183l11-10M212 184l11-10" fill="none"/>' +
        '</g>',
      hat:
        '<g stroke="#1d3045" stroke-width="6" stroke-linejoin="round">' +
        '<path fill="#3b6381" d="M106 116Q105 36 188 32Q270 36 268 116Z"/>' +
        '<path fill="#5888a0" d="M102 104Q188 94 272 104L269 129Q188 119 105 129Z"/>' +
        '<circle cx="188" cy="28" r="18" fill="#ffb564"/>' +
        '<path stroke="#98bbcb" stroke-width="4.5" fill="none" stroke-linecap="round" d="M139 95Q145 55 168 44M188 92L188 42M235 95Q229 55 208 44"/>' +
        '<rect x="135" y="102" width="32" height="22" rx="5" fill="#ffd092"/>' +
        '</g>',
      scarf:
        '<g fill="#197b75" stroke="#123f3c" stroke-width="5.5" stroke-linejoin="round">' +
        '<path d="M140 326L134 360L178 360L182 328Z"/>' +
        '<path d="M114 298Q188 325 256 296L256 334Q188 358 114 334Z"/>' +
        '<path stroke="#88dbbd" stroke-width="4.2" fill="none" stroke-linecap="round" d="M118 317Q188 342 252 315M137 346L179 348"/>' +
        '</g>',
    },
  };

  // The source scenes already contain the desk, chair and (in work and meeting)
  // laptop. Trace their visible surfaces so selecting them never duplicates a prop.
  // Coordinates below use the 512px source image plane.
  const PROP_GEOMETRY = {
    work: {
      head: [320, 96, 1],
      watch: [292, 246, -19],
      cup: [87, 242, 0.75],
      laptop: '<path d="M121 188L192 198L215 269L139 256Z" fill="#b7cbd7" fill-opacity=".23" stroke="#506779" stroke-width="2"/><path d="M155 224l7-5 8 7-7 5Z" fill="#5a91a5"/>',
      chair: '<path d="M410 182Q440 182 441 204L430 290Q423 307 407 310L412 276Q423 218 410 182Z" fill="#345e75" fill-opacity=".55" stroke="#364655" stroke-width="2"/><path d="M407 315Q422 315 417 328L389 337" fill="none" stroke="#7197a4" stroke-width="3"/>',
      desk: '<path d="M69 254L214 282L348 269L348 282L214 299L69 266Z" fill="#a76d36" fill-opacity=".52" stroke="#684326" stroke-width="2"/><path d="M79 260L213 287L337 274" fill="none" stroke="#e9b36e" stroke-width="2"/>',
    },
    study: {
      head: [339, 82, 1.03],
      watch: [228, 235, 16],
      cup: [58, 222, 0.7],
      laptop: '<path d="M43 248L110 244L131 252L64 258Z" fill="#8cabb9" stroke="#465c6c" stroke-width="2"/><path d="M44 245L109 240L128 248L63 254Z" fill="#c7d7df" stroke="#465c6c" stroke-width="2"/>',
      chair: '<path d="M447 159Q477 150 482 165Q481 194 453 266L437 287L431 268Q447 206 447 159Z" fill="#345e75" fill-opacity=".55" stroke="#364655" stroke-width="2"/><path d="M323 272Q369 263 425 272L426 281Q368 275 328 283Z" fill="#557a89" stroke="#364655" stroke-width="2"/>',
      desk: '<path d="M29 258L306 258L306 274L29 274Z" fill="#a76d36" fill-opacity=".52" stroke="#684326" stroke-width="2"/><path d="M38 263H296" stroke="#e9b36e" stroke-width="2"/>',
    },
    meeting: {
      head: [325, 83, 0.96],
      watch: [322, 224, 28],
      cup: [57, 216, 0.7],
      laptop: '<path d="M83 169L160 178L181 260L105 247Z" fill="#b7cbd7" fill-opacity=".23" stroke="#506779" stroke-width="2"/><path d="M117 207l7-5 8 7-7 5Z" fill="#5a91a5"/>',
      chair: '<path d="M432 142Q453 145 455 167L439 253L422 276L416 251Q437 185 432 142Z" fill="#345e75" fill-opacity=".55" stroke="#364655" stroke-width="2"/><path d="M397 266Q423 260 437 267L438 276L396 281Z" fill="#557a89" stroke="#364655" stroke-width="2"/>',
      desk: '<path d="M55 238L186 238L314 271L314 284L55 252Z" fill="#a76d36" fill-opacity=".52" stroke="#684326" stroke-width="2"/><path d="M63 244L182 244L303 274" fill="none" stroke="#e9b36e" stroke-width="2"/>',
    },
    coffee: { head: [263, 59, 0.72], watch: [242, 194, -8], cup: [289, 176, 0.72] },
    'walk-sign': { head: [294, 110, 0.82], watch: [387, 307, 70] },
  };

  function renderProp(pose, outfit) {
    const geometry = Object.prototype.hasOwnProperty.call(PROP_GEOMETRY, pose)
      ? PROP_GEOMETRY[pose] : null;
    if (!geometry) return '';
    let drawing = '';
    if (outfit === 'headphones' && pose === 'meeting') {
      // The meeting sprite already wears a headset. Highlight its ear cup.
      drawing = '<path d="M365 68Q374 65 376 78L375 94Q371 102 364 99L361 91L362 76Z" fill="#4c7489" fill-opacity=".72" stroke="#263b4a" stroke-width="2"/><path d="M369 75L368 91" stroke="#9bd0da" stroke-width="2" stroke-linecap="round"/>';
    } else if (outfit === 'headphones') {
      const [x, y, scale] = geometry.head;
      drawing = `<g transform="translate(${x} ${y}) scale(${scale})" stroke-linejoin="round">
        <path d="M-39 -4Q-43 -54 -6 -57Q35 -62 39 -8" fill="none" stroke="#263341" stroke-width="8"/>
        <path d="M-39 -5Q-43 -54 -6 -57Q35 -62 39 -8" fill="none" stroke="#718999" stroke-width="3"/>
        <rect x="29" y="-17" width="15" height="30" rx="7" fill="#354b5e" stroke="#202d39" stroke-width="2"/>
        <path d="M35 -10V6" stroke="#86b6c9" stroke-width="3" stroke-linecap="round"/>
      </g>`;
    } else if (outfit === 'watch') {
      const [x, y, angle] = geometry.watch;
      drawing = `<g transform="translate(${x} ${y}) rotate(${angle})" stroke="#233746" stroke-width="1.8">
        <rect x="-5" y="-11" width="10" height="22" rx="2" fill="#466379"/>
        <rect x="-8" y="-7" width="16" height="14" rx="4" fill="#829ba9"/>
        <rect x="-5" y="-4.5" width="10" height="9" rx="2" fill="#193749"/>
        <path d="M0 -3V0L3 1" fill="none" stroke="#a5e2db" stroke-width="1.2"/>
      </g>`;
    } else if (outfit === 'cup' && geometry.cup) {
      const [x, y, scale] = geometry.cup;
      drawing = `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#36535b" stroke-width="2" stroke-linejoin="round">
        <path d="M12 -5Q27 -8 24 3Q22 10 12 7" fill="none" stroke="#36535b" stroke-width="4"/>
        <path d="M-14 -9L-11 9Q0 15 11 9L14 -9Z" fill="#398c86"/>
        <ellipse cx="0" cy="-9" rx="14" ry="4" fill="#e6d3b3"/>
        <ellipse cx="0" cy="-8.5" rx="10" ry="2" fill="#694a37" stroke="none"/>
      </g>`;
    } else if (['laptop', 'chair', 'desk'].includes(outfit)) {
      drawing = geometry[outfit] || '';
    }
    return drawing ? `<g data-accessory="${outfit}"><g transform="scale(0.703125)">${drawing}</g></g>` : '';
  }

  const EXERCISE_POSES = new Set(['run', 'exercise', 'stretch', 'pushups']);

  const previewOverlays = new WeakMap();
  function renderPreview(previewStage, outfit) {
    if (!previewStage) return;
    let overlay = previewOverlays.get(previewStage);
    if (!overlay) {
      overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      overlay.setAttribute('viewBox', '0 0 360 360');
      overlay.setAttribute('aria-hidden', 'true');
      overlay.classList.add('wear');
      previewStage.appendChild(overlay);
      previewOverlays.set(previewStage, overlay);
    }
    const legacy = Object.prototype.hasOwnProperty.call(OUTFIT_BY_POSE.work, outfit)
      ? OUTFIT_BY_POSE.work[outfit] : '';
    overlay.innerHTML = legacy + renderProp('work', outfit);
  }
  if (typeof globalThis !== 'undefined') globalThis.WaneesWardrobe = { renderPreview };

  const stage = document.getElementById('avatar-stage');
  if (!stage) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 360 360');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('wear');

  function update() {
    const root = document.getElementById('widget-root');
    const { pose, outfit, prayerActive } = stage.dataset;
    const isPrayer = pose === 'prayer' || prayerActive === 'true';
    const isExercise = EXERCISE_POSES.has(pose);
    // Cleanly hide face/head/neck accessories in minimal view, prayer, or exercise/running poses
    if ((root && root.dataset.view === 'minimal') || isPrayer || isExercise) {
      svg.remove();
      if (isPrayer) {
        stage.dataset.wardrobeSuspended = 'prayer';
      } else if (isExercise) {
        stage.dataset.wardrobeSuspended = 'exercise';
      } else {
        delete stage.dataset.wardrobeSuspended;
      }
      return;
    }
    if (stage.dataset.wardrobeSuspended) {
      delete stage.dataset.wardrobeSuspended;
    }
    const poseSet = OUTFIT_BY_POSE[pose];
    if (!poseSet) {
      svg.remove();
      return;
    }
    const where = stage.querySelector('.break-upper-lock') || stage.querySelector('.rig-sprite-box') || stage;
    const eyes = CLOSED_EYES[pose] || '';
    const accessory = (Object.prototype.hasOwnProperty.call(poseSet, outfit) ? poseSet[outfit] : '')
      + renderProp(pose, outfit);
    svg.innerHTML = '<g class="closed-eyes">' + eyes + '</g>' + accessory;
    if (svg.parentElement !== where) where.appendChild(svg);
  }

  new MutationObserver(update).observe(stage, {
    attributes: true,
    attributeFilter: ['data-pose', 'data-outfit', 'data-prayer-active'],
    childList: true,
  });
  const widgetRoot = document.getElementById('widget-root');
  if (widgetRoot) {
    new MutationObserver(update).observe(widgetRoot, {
      attributes: true,
      attributeFilter: ['data-view'],
    });
  }
  update();
})();
