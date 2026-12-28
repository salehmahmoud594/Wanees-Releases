/**
 * Animated WebP & cohesive PNG scene renderer for Wanees (ونيس).
 * Zero inline handlers so strict CSP works; fallback images are wired via JS listeners.
 */
(function (root) {
  const SCENE_PRIMARY = {
    work: '../../../assets/scene-work.webp',
    'walk-sign': '../../../assets/scene-break.webp',
    coffee: '../../../assets/scene-coffee.webp',
    meeting: '../../../assets/scene-meeting.webp',
    run: '../../../assets/scene-run.webp',
    pushups: '../../../assets/scene-pushups.webp',
    study: '../../../assets/scene-study.webp',
  };

  const SCENE_FALLBACK = {
    work: '../../../assets/scene-work.png',
    'walk-sign': '../../../assets/scene-break.png',
    coffee: '../../../assets/scene-coffee.png',
    meeting: '../../../assets/scene-meeting.png',
    run: '../../../assets/scene-run.png',
    pushups: '../../../assets/scene-pushups.png',
    study: '../../../assets/scene-study.png',
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toFileUrl(filePath) {
    const normalized = String(filePath || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '');
    const encoded = encodeURI(normalized).replace(/#/g, '%23').replace(/\?/g, '%3F');
    return `file:///${encoded}`;
  }

  function renderScene({ animation, color, signText, customAvatarPath }) {
    const isCustom = Boolean(customAvatarPath);
    const accent = /^#[0-9a-fA-F]{6}$/.test(String(color || '').trim()) ? String(color).trim() : '#e87a3e';

    if (!isCustom && animation === 'walk-sign') {
      const rawSign = (signText || 'بريك').slice(0, 14);
      const safeSign = escapeHtml(rawSign);
      const signLenClass = rawSign.length > 7 ? ' sign-ink--long' : '';
      return `
        <div class="rig-wrap rig-walk-locked">
          <div class="rig-sprite-box">
            <img class="scene-img break-legs-layer" src="../../../assets/scene-break-legs.webp" data-fallback="../../../assets/scene-break.png" alt="" draggable="false">
            <div class="break-upper-lock">
              <img class="scene-img break-upper-layer" src="../../../assets/scene-break-upper.png" data-fallback="../../../assets/scene-break.png" alt="" draggable="false">
              <div class="sign-text-overlay" dir="rtl"><span class="sign-ink${signLenClass}">${safeSign}</span></div>
            </div>
          </div>
        </div>`;
    }

    const primarySrc = isCustom
      ? toFileUrl(customAvatarPath)
      : SCENE_PRIMARY[animation] || SCENE_PRIMARY.work;
    const fallbackSrc = isCustom ? primarySrc : SCENE_FALLBACK[animation] || SCENE_FALLBACK.work;

    const animClass =
      animation === 'pushups'
        ? 'rig-pushups'
        : animation === 'study'
          ? 'rig-study'
          : animation === 'run'
            ? 'rig-run'
            : animation === 'coffee'
              ? 'rig-coffee-webp'
              : animation === 'meeting'
                ? 'rig-meeting-webp'
                : 'rig-work-webp';

    const ambientOverlay =
      animation === 'meeting' && !isCustom
        ? `<div class="voice-bars" style="--bar-color:${accent}" aria-hidden="true">
             <span class="vbar b1"></span><span class="vbar b2"></span><span class="vbar b3"></span><span class="vbar b4"></span>
           </div>`
        : animation === 'study' && !isCustom
          ? `<div class="study-glow" style="--glow-color:${accent}" aria-hidden="true"></div>`
          : '';

    const fallbackAttr = primarySrc !== fallbackSrc ? ` data-fallback="${escapeHtml(fallbackSrc)}"` : '';

    return `
      <div class="rig-wrap ${animClass}">
        ${ambientOverlay}
        <div class="rig-sprite-box">
          <img class="scene-img" src="${escapeHtml(primarySrc)}"${fallbackAttr} alt="" draggable="false">
        </div>
      </div>`;
  }

  const HOODIE_PALETTES = {
    red: null,
    navy: [42, 68, 128],
    emerald: [28, 126, 86],
    charcoal: [54, 56, 62],
    purple: [112, 66, 168],
    amber: [198, 114, 34],
  };

  // Regions use the same 360 × 360 coordinate plane as the wardrobe overlays.
  // The regions keep recoloring off the desk, chair, lamp and other scenery.
  const APPEARANCE_REGIONS = {
    work: { head: [198, 26, 53, 80], skin: [[145, 146, 72, 40]], pants: [[151, 209, 78, 100], [234, 199, 49, 42]], shoes: [[119, 296, 61, 28], [164, 308, 52, 35]] },
    study: { head: [204, 12, 65, 88], skin: [[116, 133, 95, 48]], pants: [[101, 198, 145, 104]], shoes: [[63, 292, 115, 48]] },
    meeting: { head: [198, 12, 61, 88], skin: [[125, 132, 122, 51]], pants: [[138, 203, 118, 103]], shoes: [[120, 295, 98, 52]] },
    coffee: { head: [162, 12, 45, 72], skin: [[161, 108, 71, 51]], pants: [[138, 189, 82, 133]], shoes: [[132, 309, 98, 44]] },
    run: { head: [201, 31, 60, 73], skin: [[78, 142, 38, 47], [248, 105, 45, 45]], pants: [[73, 171, 224, 145]], shoes: [[23, 244, 49, 66], [250, 311, 77, 43]] },
    pushups: { head: [286, 157, 54, 70], skin: [[268, 311, 45, 40]], pants: [[38, 230, 155, 103]], shoes: [[12, 287, 50, 60]] },
    'break-upper': { head: [180, 44, 55, 70], skin: [[102, 100, 35, 44], [251, 207, 34, 44]], pants: [[165, 215, 84, 35]], shoes: [] },
    break: { head: [180, 44, 55, 70], skin: [[102, 100, 35, 44], [251, 207, 34, 44]], pants: [[130, 215, 136, 113]], shoes: [[116, 304, 57, 49], [225, 307, 53, 46]] },
  };

  const APPEARANCE_COLORS = {
    skinTone: { fair: [255, 202, 160], warm: [218, 146, 86], olive: [179, 143, 90], deep: [126, 74, 46] },
    hairTint: { dark: [34, 26, 24], brown: [99, 62, 39], auburn: [132, 60, 33], silver: [151, 150, 144] },
    beardColor: { dark: [34, 26, 24], brown: [99, 62, 39], auburn: [132, 60, 33], silver: [151, 150, 144] },
    pantsColor: { navy: [48, 70, 111], charcoal: [58, 61, 66], olive: [91, 103, 65], khaki: [169, 145, 98] },
    shoeColor: { white: [235, 235, 227], black: [46, 48, 51], brown: [115, 73, 43], navy: [47, 67, 104] },
  };

  function inRegion(x, y, rect) {
    return rect && x >= rect[0] && y >= rect[1] && x < rect[0] + rect[2] && y < rect[1] + rect[3];
  }

  function recolorPixel(data, i, target, reference, amount = 1) {
    const luminance = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    const factor = Math.max(0.25, Math.min(1.65, luminance / reference));
    for (let channel = 0; channel < 3; channel += 1) {
      const value = Math.min(255, target[channel] * factor);
      data[i + channel] = Math.round(data[i + channel] * (1 - amount) + value * amount);
    }
  }

  function clampUnit(value) {
    return Math.max(0, Math.min(1, value));
  }

  function tintAppearancePixels(imageData, profile = {}, pose = 'work') {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    const regions = APPEARANCE_REGIONS[pose];
    if (!regions || !width || !height) return imageData;
    const skin = APPEARANCE_COLORS.skinTone[profile.skinTone];
    const hair = APPEARANCE_COLORS.hairTint[profile.hairTint];
    const beard = APPEARANCE_COLORS.beardColor[profile.beardColor];
    const pants = APPEARANCE_COLORS.pantsColor[profile.pantsColor];
    const shoes = APPEARANCE_COLORS.shoeColor[profile.shoeColor];
    const [hx, hy, hw, hh] = regions.head;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        if (data[i + 3] < 32) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const px = x * 360 / width, py = y * 360 / height;
        const head = inRegion(px, py, regions.head);
        const u = (px - hx) / hw, v = (py - hy) / hh;
        const darkHair = r < 145 && g < 115 && b < 100 && r >= g && g >= b && r - b >= 7;
        const skinPixel = r > 150 && g > 90 && b > 55 && r > g + 13 && g > b + 12 && r - g < 90 && g - b < 85;
        const hairPixel = head && v < 0.43 && darkHair && (pose !== 'meeting' || px < 242);
        const beardPixel = head && v > 0.68 && darkHair;
        // The rear shoe overlaps the trouser bounding box below the angled cuff.
        const belowCuff = pose !== 'pushups' || px < 34 + (py - 294) * 0.8;
        const exercise = pose === 'run' || pose === 'pushups';
        if (hairPixel && profile.hairStyle === 'short' && v < 0.11) {
          // Trim the top of the silhouette while keeping the original drawing.
          const trim = Math.max(0, Math.min(1, (v - 0.055) / 0.055));
          data[i + 3] = Math.round(data[i + 3] * trim);
        }
        if (hairPixel && profile.hairStyle === 'side-part' && v > 0.03 && v < 0.34 &&
            Math.abs(u - (0.68 - (v - 0.03) * 0.65)) < 0.035) {
          recolorPixel(data, i, [172, 120, 84], 90, 0.8);
        } else if (hairPixel && hair) {
          recolorPixel(data, i, hair, 67);
        } else if (beardPixel && (profile.beardStyle === 'short' || profile.beardStyle === 'goatee') &&
            (profile.beardStyle === 'short' ? v > 0.88 : (u < 0.31 || u > 0.72) && v < 0.92)) {
          recolorPixel(data, i, skin || [224, 158, 110], 66, 0.85);
        } else if (beardPixel && beard) {
          recolorPixel(data, i, beard, 67);
        } else if (skin && skinPixel && (head || regions.skin.some((rect) => inRegion(px, py, rect)))) {
          recolorPixel(data, i, skin, 173, 0.75);
        } else if (shoes && belowCuff && regions.shoes.some((rect) => inRegion(px, py, rect)) &&
            Math.max(r, g, b) - Math.min(r, g, b) < (exercise ? 72 : 48) && r > 65) {
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          const strength = clampUnit(((exercise ? 72 : 48) - chroma) / 22) * clampUnit((r - 65) / 35);
          recolorPixel(data, i, shoes, 205, strength);
        } else if (pants && (pose !== 'pushups' || !belowCuff) && regions.pants.some((rect) => inRegion(px, py, rect)) &&
            r > 65 && r - b < 85 && g >= r - 60 && b <= g + 15) {
          // Beige fabric is much less saturated than the wood in the work scene.
          const strength = exercise ? clampUnit((85 - (r - b)) / 22) * clampUnit((r - 65) / 20)
            : (pose === 'work' ? clampUnit((53 - (r - b)) / 18) * clampUnit((r - 88) / 40)
            : clampUnit((85 - (r - b)) / 30) * clampUnit((r - 65) / 40));
          recolorPixel(data, i, pants, 177, strength);
        }
      }
    }
    return imageData;
  }

  function applyAppearance(containerEl, profile = {}) {
    if (!containerEl) return;
    if (typeof containerEl._tintStop === 'function') containerEl._tintStop();
    containerEl._tintStop = null;
    const hoodie = HOODIE_PALETTES[profile.hoodieColor];
    const localFields = ['skinTone', 'hairTint', 'beardColor', 'pantsColor', 'shoeColor', 'hairStyle', 'beardStyle'];
    if (!hoodie && !localFields.some((key) => profile[key] && profile[key] !== 'default')) return;
    const img = containerEl.matches && containerEl.matches('img')
      ? containerEl
      : containerEl.querySelector('.break-upper-layer') || containerEl.querySelector('.scene-img') ||
        containerEl.querySelector('#avatar-preview');
    if (!img) return;
    const source = img.currentSrc || img.src || '';
    const match = source.match(/scene-(work|study|meeting|coffee|run|pushups|break-upper|break)\.(?:webp|png)(?:[?#]|$)/i) || (img.dataset.pose ? [null, img.dataset.pose] : null);
    // Never recolor an unknown or uploaded image.
    if (!match) return;
    const stops = [];
    containerEl._tintStop = () => {
      stops.forEach((stop) => stop());
    };
    stops.push(attachAppearance(img, profile, match[1].toLowerCase()));
    const legs = containerEl.querySelector && containerEl.querySelector('.break-legs-layer');
    if (legs && (profile.pantsColor && profile.pantsColor !== 'default' ||
        profile.shoeColor && profile.shoeColor !== 'default')) {
      stops.push(attachAppearance(legs, { pantsColor: profile.pantsColor, shoeColor: profile.shoeColor }, 'break'));
    }
  }

  function attachAppearance(img, profile, pose) {
    const source = img.currentSrc || img.src || '';
    const hoodie = HOODIE_PALETTES[profile.hoodieColor];
    const canvas = document.createElement('canvas');
    const preview = img.id === 'avatar-preview';
    const upper = img.classList.contains('break-upper-layer');
    canvas.className = preview ? 'avatar-appearance-canvas' : img.className + ' avatar-appearance-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.pointerEvents = 'none';
    if (preview) {
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.objectFit = 'contain';
      canvas.style.gridArea = '1 / 1';
      img.style.gridArea = '1 / 1';
    } else if (upper) {
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return () => {};
    img.insertAdjacentElement('afterend', canvas);
    const originalVisibility = img.style.visibility;
    let stopped = false;
    let timerId = null;
    let decoder = null;
    let request = null;
    let frameIndex = 0;
    let playing = false;
    function stop() {
      if (stopped) return;
      stopped = true;
      if (timerId !== null) clearTimeout(timerId);
      if (request) request.abort();
      if (decoder) { try { decoder.close(); } catch {} }
      document.removeEventListener('visibilitychange', onVisibility);
      img.removeEventListener('load', start);
      img.style.visibility = originalVisibility;
      canvas.remove();
    }
    function drawFrame(sourceFrame = img) {
      if (stopped || document.hidden || !img.complete || !img.naturalWidth) return;
      if (!img.isConnected) { stop(); return; }
      const width = Math.min(420, img.naturalWidth);
      const height = Math.max(1, Math.round(img.naturalHeight * width / img.naturalWidth));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      try {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(sourceFrame, 0, 0, width, height);
        const frame = ctx.getImageData(0, 0, width, height);
        tintAppearancePixels(frame, profile, pose);
        if (hoodie) tintHoodiePixels(frame, hoodie);
        ctx.putImageData(frame, 0, 0);
        img.style.visibility = 'hidden';
      } catch {
        // A blocked canvas must leave the original sprite visible.
        stop();
      }
    }
    async function playFrame() {
      if (stopped || document.hidden || !decoder || playing) return;
      playing = true;
      let decoded;
      try {
        decoded = await decoder.decode({ frameIndex });
        if (stopped) return;
        drawFrame(decoded.image);
        const count = decoder.tracks.selectedTrack.frameCount;
        frameIndex = (frameIndex + 1) % Math.max(1, count);
        const duration = Math.max(16, (decoded.image.duration || 80000) / 1000);
        if (!document.hidden) timerId = setTimeout(playFrame, duration);
      } catch {
        if (!stopped) drawFrame();
      } finally {
        if (decoded) decoded.image.close();
        playing = false;
      }
    }
    function onVisibility() {
      if (timerId !== null) clearTimeout(timerId);
      timerId = null;
      if (!document.hidden && !stopped) {
        if (decoder) playFrame();
        else drawFrame();
      }
    }
    async function start() {
      if (stopped) return;
      drawFrame();
      if (typeof ImageDecoder === 'undefined' || !/\.webp(?:[?#]|$)/i.test(source)) return;
      try {
        if (!await ImageDecoder.isTypeSupported('image/webp') || stopped) return;
        // Local packaged assets are read through XHR, which also supports file: URLs.
        const bytes = await new Promise((resolve, reject) => {
          request = new XMLHttpRequest();
          request.open('GET', source);
          request.responseType = 'arraybuffer';
          request.onload = () => request.response ? resolve(request.response) : reject(new Error('No sprite data'));
          request.onerror = request.onabort = () => reject(new Error('Sprite unavailable'));
          request.send();
        });
        request = null;
        if (stopped) return;
        decoder = new ImageDecoder({ data: bytes, type: 'image/webp' });
        await decoder.tracks.ready;
        if (!stopped && !document.hidden) playFrame();
      } catch {
        if (decoder) { try { decoder.close(); } catch {} decoder = null; }
      }
    }
    document.addEventListener('visibilitychange', onVisibility);
    if (img.complete && img.naturalWidth) start();
    else img.addEventListener('load', start, { once: true });
    return stop;
  }

  function tintHoodiePixels(imageData, targetRgb) {
    const data = imageData.data;
    const [tr, tg, tb] = targetRgb;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 20) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const redGreen = r - g;
      const redBlue = r - b;
      // Include dark red folds and antialiased edges. Orange wood and skin
      // have a larger green-blue difference than the red fabric.
      if (redGreen <= 10 || redBlue <= 12 || g - b > Math.max(10, redGreen * 0.28)) continue;
      const hueRatio = redGreen / redBlue;
      if (hueRatio < 0.76) continue;
      const strength = Math.min(1, (redGreen - 10) / 18) *
        Math.min(1, (hueRatio - 0.76) / 0.12);
      if (strength <= 0) continue;
      // Preserve the source shading, including dark outlines, while
      // replacing the red hue in the fabric.
      const shade = Math.max(0.12, r / 194);
      const target = [tr, tg, tb];
      for (let channel = 0; channel < 3; channel++) {
        const value = Math.min(255, target[channel] * shade);
        data[i + channel] = Math.round(data[i + channel] * (1 - strength) + value * strength);
      }
    }
    return imageData;
  }

  function applyHoodieTint(containerEl, hoodieColor) {
    if (!containerEl) return;
    if (typeof containerEl._tintStop === 'function') {
      containerEl._tintStop();
      containerEl._tintStop = null;
    }
    const targetRgb = HOODIE_PALETTES[hoodieColor];
    if (!targetRgb) return;

    const img = containerEl.querySelector('.break-upper-layer') || containerEl.querySelector('.scene-img');
    if (!img) return;

    const isStaticUpper = img.classList.contains('break-upper-layer');
    const canvas = document.createElement('canvas');
    canvas.className = `${img.className} hoodie-tint-canvas`;
    canvas.style.pointerEvents = 'none';
    if (isStaticUpper) {
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
    }
    img.classList.add('hoodie-tint-source');
    img.insertAdjacentElement('afterend', canvas);

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let stopped = false;
    let timerId = null;

    function drawFrame() {
      if (stopped || document.hidden || !img.complete || !img.naturalWidth) return;
      if (!containerEl.isConnected) {
        stop();
        return;
      }
      const scale = Math.min(1, 280 / img.naturalWidth);
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      try {
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        tintHoodiePixels(frame, targetRgb);
        ctx.putImageData(frame, 0, 0);
      } catch {
        // If canvas is tainted, revert gracefully to original image
        img.classList.remove('hoodie-tint-source');
        canvas.remove();
        stop();
      }
    }

    function stop() {
      stopped = true;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    containerEl._tintStop = stop;
    if (img.complete && img.naturalWidth) {
      drawFrame();
    } else {
      img.addEventListener('load', drawFrame, { once: true });
    }
    if (!isStaticUpper && !/\.png(\?|$)/i.test(img.currentSrc || img.src || '')) {
      timerId = setInterval(drawFrame, 80);
    }
  }

  // Visual state hooks used by the V3 widget layer. Keep these outside the
  // scene renderer so existing animated scenes and fallback assets stay intact.
  function setReaction(stage, reaction) {
    if (!stage) return;
    stage.dataset.reaction = reaction || '';
    stage.classList.remove(
      'reaction-wave',
      'reaction-celebrate',
      'reaction-stretch',
      'reaction-yawn',
      'reaction-sleep',
    );
    if (reaction) stage.classList.add(`reaction-${reaction}`);
  }

  function setEnvironment(stage, environment, outfit, options = {}) {
    if (!stage) return;
    const normalized = environment === 'winter' ? 'snow' : environment || 'day';
    stage.dataset.environment = normalized;
    stage.dataset.outfit = outfit || 'default';
    if (options.mode) stage.dataset.envMode = options.mode;
    if (options.effectsLevel) stage.dataset.envEffects = options.effectsLevel;
  }

  // Serene, original Wanees Mosque Adhan Card SVG (D01) rendered over C02.
  // Non-interactive visual layer with time-of-day themes (fajr, dhuhr, asr, maghrib, isha).
  function renderCelestial(theme) {
    if (theme.celestial === 'midday-sun') {
      return `
        <g class="mosque-celestial mosque-sun">
          <circle cx="116" cy="146" r="28" fill="${theme.sunGlow}" opacity="0.2"/>
          <path d="M116 119 L120.5 127 L129.5 123 L128.5 132 L138 133 L132 140 L140 146 L132 152 L138 159 L128.5 160 L129.5 169 L120.5 165 L116 173 L111.5 165 L102.5 169 L103.5 160 L94 159 L100 152 L92 146 L100 140 L94 133 L103.5 132 L102.5 123 L111.5 127 Z" fill="${theme.sunGlow}"/>
          <circle cx="116" cy="146" r="16" fill="${theme.sunCore}"/>
        </g>`;
    }
    if (theme.celestial === 'afternoon-sun') {
      return `
        <g class="mosque-celestial mosque-sun">
          <circle cx="102" cy="166" r="30" fill="${theme.sunGlow}" opacity="0.24"/>
          <circle cx="102" cy="166" r="20.5" fill="${theme.sunGlow}"/>
          <circle cx="102" cy="166" r="15" fill="${theme.sunCore}"/>
        </g>`;
    }
    if (theme.celestial === 'sunset-sun') {
      return `
        <g class="mosque-celestial mosque-sun">
          <circle cx="180" cy="158" r="38" fill="${theme.sunGlow}" opacity="0.26"/>
          <circle cx="180" cy="158" r="24" fill="${theme.sunGlow}" opacity="0.9"/>
          <circle cx="180" cy="158" r="17" fill="${theme.sunCore}"/>
        </g>`;
    }
    if (theme.celestial === 'dawn-crescent') {
      return `
        <g class="mosque-celestial mosque-night">
          <circle cx="112" cy="148" r="22" fill="${theme.moonColor}" opacity="0.18"/>
          <path d="M116 132 A14 14 0 1 0 124 157 A11.5 11.5 0 1 1 116 132 Z" fill="${theme.moonColor}"/>
        </g>`;
    }
    return `
      <g class="mosque-celestial mosque-night">
        <circle cx="114" cy="146" r="26" fill="${theme.moonColor}" opacity="0.16"/>
        <path d="M119 128 A16 16 0 1 0 128 158 A13 13 0 1 1 119 128 Z" fill="${theme.moonColor}"/>
      </g>`;
  }

  function renderSkyStars(theme) {
    if (theme.celestial === 'dawn-crescent') {
      return `
        <circle class="mosque-star" cx="152" cy="140" r="1.9" fill="${theme.starColor}" opacity="0.9"/>
        <circle class="mosque-star" cx="212" cy="146" r="1.6" fill="${theme.starColor}" opacity="0.75"/>
        <circle class="mosque-star" cx="238" cy="166" r="1.4" fill="${theme.starColor}" opacity="0.65"/>
        <circle class="mosque-star" cx="102" cy="196" r="1.5" fill="${theme.starColor}" opacity="0.6"/>`;
    }
    if (theme.celestial === 'night-moon') {
      return `
        <circle class="mosque-star" cx="156" cy="138" r="2.1" fill="${theme.starColor}"/>
        <circle class="mosque-star" cx="206" cy="142" r="1.8" fill="${theme.starColor}" opacity="0.9"/>
        <circle class="mosque-star" cx="234" cy="162" r="2" fill="${theme.starColor}" opacity="0.82"/>
        <circle class="mosque-star" cx="182" cy="158" r="1.4" fill="${theme.starColor}" opacity="0.75"/>
        <circle class="mosque-star" cx="98" cy="196" r="1.7" fill="${theme.starColor}" opacity="0.72"/>
        <circle class="mosque-star" cx="256" cy="198" r="1.6" fill="${theme.starColor}" opacity="0.8"/>
        <circle class="mosque-star" cx="144" cy="180" r="1.3" fill="${theme.starColor}" opacity="0.65"/>`;
    }
    return '';
  }

  function renderPrayerScene({ prayerKey = 'dhuhr', reducedMotion = false } = {}) {
    const pv = root.PrayerVisual;
    const theme = pv && pv.resolvePrayerTheme
      ? pv.resolvePrayerTheme(prayerKey)
      : {
          key: 'dhuhr',
          headlineAr: 'حان الآن موعد',
          prayerLabelAr: 'صلاة الظهر',
          mode: 'light',
          cardBg: '#f6f7f9',
          cardBorder: '#e1e5eb',
          patternColor: '#d4dae3',
          patternOpacity: 0.34,
          titleColor: '#52565e',
          accentColor: '#e8902a',
          skyStops: [
            { offset: '0%', color: '#9cd0fa' },
            { offset: '100%', color: '#c4e4fd' },
          ],
          celestial: 'midday-sun',
          sunCore: '#ffd43b',
          sunGlow: '#ff9f2e',
          moonColor: '#fff3d6',
          starColor: '#ffffff',
          horizonColor: '#697e57',
          wallLight: '#f4e0d2',
          wallMid: '#ead0bf',
          wallShadow: '#d7b8a5',
          domeLight: '#f5b03d',
          domeMid: '#e28f22',
          domeDark: '#bf6c14',
          archColor: '#242b2e',
          windowGlow: '#242b2e',
          windowGlowOpacity: 0,
          finialColor: '#df9429',
          leafA: '#5f464e',
          leafB: '#6e7f5a',
          leafC: '#7b635a',
          shadowColor: '#1f2a33',
        };

    const safeKey = theme.key || 'dhuhr';
    const reducedClass = reducedMotion ? ' is-reduced' : '';
    const gradId = `mc-sky-${safeKey}`;
    const domeId = `mc-dome-${safeKey}`;
    const patId = `mc-pat-${safeKey}`;
    const cloudClipId = `mc-cloud-${safeKey}`;
    const skyStopsSvg = theme.skyStops
      .map((s) => `<stop offset="${s.offset}" stop-color="${s.color}"/>`)
      .join('');
    const winFill = theme.windowGlowOpacity > 0 ? theme.windowGlow : theme.archColor;
    const winOpacity = theme.windowGlowOpacity > 0 ? theme.windowGlowOpacity : 1;

    return `
      <div class="rig-wrap rig-prayer rig-prayer--${safeKey}${reducedClass}" data-prayer-theme="${safeKey}" data-prayer-mode="${theme.mode}">
        <div class="mosque-card" dir="rtl" role="region" aria-label="${escapeHtml(theme.headlineAr)} ${escapeHtml(theme.prayerLabelAr)}">
          <svg class="prayer-scene-svg mosque-card-svg" viewBox="0 0 360 360" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeHtml(theme.headlineAr)} ${escapeHtml(theme.prayerLabelAr)}">
            <defs>
              <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                ${skyStopsSvg}
              </linearGradient>
              <linearGradient id="${domeId}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="${theme.domeLight}"/>
                <stop offset="58%" stop-color="${theme.domeMid}"/>
                <stop offset="100%" stop-color="${theme.domeDark}"/>
              </linearGradient>
              <pattern id="${patId}" width="48" height="48" patternUnits="userSpaceOnUse">
                <path d="M24 2 L46 24 L24 46 L2 24 Z M10 10 H38 V38 H10 Z" fill="none" stroke="${theme.patternColor}" stroke-width="1" opacity="${theme.patternOpacity}"/>
                <circle cx="24" cy="24" r="5" fill="none" stroke="${theme.patternColor}" stroke-width="0.9" opacity="${theme.patternOpacity}"/>
              </pattern>
              <clipPath id="${cloudClipId}">
                <path d="M56 300 C56 266 76 238 106 230 C110 166 144 126 184 126 C220 126 248 152 256 186 C284 190 304 214 304 246 C318 258 320 282 310 300 Z"/>
              </clipPath>
            </defs>

            <!-- Soft rounded card shell -->
            <rect x="10" y="10" width="340" height="340" rx="28" fill="${theme.cardBg}" stroke="${theme.cardBorder}" stroke-width="2"/>
            <rect x="10" y="10" width="340" height="340" rx="28" fill="url(#${patId})"/>

            <!-- Minimal two-line typography hierarchy -->
            <text x="180" y="54" text-anchor="middle" fill="${theme.titleColor}" font-family="'IBM Plex Sans Arabic', 'Cairo', 'Tajawal', sans-serif" font-size="22" font-weight="600">${escapeHtml(theme.headlineAr)}</text>
            <text x="180" y="96" text-anchor="middle" fill="${theme.accentColor}" font-family="'IBM Plex Sans Arabic', 'Cairo', 'Tajawal', sans-serif" font-size="35" font-weight="800">${escapeHtml(theme.prayerLabelAr)}</text>

            <!-- Soft rounded sky / cloud backdrop -->
            <g class="mosque-backdrop">
              <path d="M56 300 C56 266 76 238 106 230 C110 166 144 126 184 126 C220 126 248 152 256 186 C284 190 304 214 304 246 C318 258 320 282 310 300 Z" fill="url(#${gradId})"/>
              <g clip-path="url(#${cloudClipId})">
                ${renderSkyStars(theme)}
              </g>
              ${renderCelestial(theme)}
            </g>

            <!-- Ground foliage (left & right) -->
            <g class="mosque-foliage">
              <path d="M74 298 C60 286 52 268 58 250 C72 262 82 280 84 298 Z" fill="${theme.leafA}"/>
              <path d="M84 298 C76 278 76 258 86 244 C94 260 94 282 92 298 Z" fill="${theme.leafB}"/>
              <path d="M68 298 C50 294 40 280 44 266 C56 272 68 284 74 298 Z" fill="${theme.leafC}"/>
              <path d="M286 298 C300 286 308 268 302 250 C288 262 278 280 276 298 Z" fill="${theme.leafA}"/>
              <path d="M276 298 C284 278 284 258 274 244 C266 260 266 282 268 298 Z" fill="${theme.leafB}"/>
              <path d="M292 298 C310 294 320 280 316 266 C304 272 292 284 286 298 Z" fill="${theme.leafC}"/>
            </g>

            <!-- Original Mosque Illustration -->
            <g class="mosque-architecture">
              <!-- Outer slender minarets (left & right) -->
              <rect x="86" y="218" width="20" height="80" rx="2" fill="${theme.wallMid}"/>
              <rect x="83" y="215" width="26" height="5" rx="2" fill="${theme.wallShadow}"/>
              <path d="M85 215 Q96 196 107 215 Z" fill="url(#${domeId})"/>
              <line x1="96" y1="196" x2="96" y2="188" stroke="${theme.finialColor}" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="96" cy="187" r="1.8" fill="${theme.finialColor}"/>
              <path d="M92 238 Q96 232 100 238 L100 256 L92 256 Z" fill="${winFill}" opacity="${winOpacity}"/>

              <rect x="254" y="218" width="20" height="80" rx="2" fill="${theme.wallMid}"/>
              <rect x="251" y="215" width="26" height="5" rx="2" fill="${theme.wallShadow}"/>
              <path d="M253 215 Q264 196 275 215 Z" fill="url(#${domeId})"/>
              <line x1="264" y1="196" x2="264" y2="188" stroke="${theme.finialColor}" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="264" cy="187" r="1.8" fill="${theme.finialColor}"/>
              <path d="M260 238 Q264 232 268 238 L268 256 L260 256 Z" fill="${winFill}" opacity="${winOpacity}"/>

              <!-- Inner towers / side domes (left & right) -->
              <rect x="114" y="206" width="26" height="92" rx="2" fill="${theme.wallShadow}"/>
              <rect x="111" y="203" width="32" height="5" rx="2" fill="${theme.wallMid}"/>
              <path d="M112 203 C112 184 127 176 127 174 C127 176 142 184 142 203 Z" fill="url(#${domeId})"/>
              <line x1="127" y1="174" x2="127" y2="164" stroke="${theme.finialColor}" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="127" cy="163" r="1.9" fill="${theme.finialColor}"/>
              <path d="M122 222 Q127 215 132 222 L132 242 L122 242 Z" fill="${winFill}" opacity="${winOpacity}"/>

              <rect x="220" y="206" width="26" height="92" rx="2" fill="${theme.wallShadow}"/>
              <rect x="217" y="203" width="32" height="5" rx="2" fill="${theme.wallMid}"/>
              <path d="M218 203 C218 184 233 176 233 174 C233 176 248 184 248 203 Z" fill="url(#${domeId})"/>
              <line x1="233" y1="174" x2="233" y2="164" stroke="${theme.finialColor}" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="233" cy="163" r="1.9" fill="${theme.finialColor}"/>
              <path d="M228 222 Q233 215 238 222 L238 242 L228 242 Z" fill="${winFill}" opacity="${winOpacity}"/>

              <!-- Side courtyard wings -->
              <rect x="98" y="256" width="46" height="42" fill="${theme.wallLight}"/>
              <rect x="216" y="256" width="46" height="42" fill="${theme.wallLight}"/>
              <path d="M108 274 Q113 268 118 274 L118 290 L108 290 Z" fill="${winFill}" opacity="${winOpacity}"/>
              <path d="M124 274 Q129 268 134 274 L134 290 L124 290 Z" fill="${winFill}" opacity="${winOpacity}"/>
              <path d="M226 274 Q231 268 236 274 L236 290 L226 290 Z" fill="${winFill}" opacity="${winOpacity}"/>
              <path d="M242 274 Q247 268 252 274 L252 290 L242 290 Z" fill="${winFill}" opacity="${winOpacity}"/>

              <!-- Central main dome -->
              <path d="M144 232 C144 196 168 182 180 166 C192 182 216 196 216 232 Z" fill="url(#${domeId})"/>
              <line x1="180" y1="166" x2="180" y2="148" stroke="${theme.finialColor}" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="180" cy="156" r="3" fill="${theme.finialColor}"/>
              <path d="M180 140 A5.5 5.5 0 1 0 184 149 A4.2 4.2 0 1 1 180 140 Z" fill="${theme.finialColor}"/>

              <!-- Central prayer hall & arched doorway -->
              <rect x="142" y="232" width="76" height="66" rx="2" fill="${theme.wallLight}"/>
              <rect x="142" y="230" width="76" height="5" rx="2" fill="${theme.wallShadow}"/>
              <path d="M162 298 L162 264 Q162 252 180 246 Q198 252 198 264 L198 298 Z" fill="${theme.archColor}"/>
              <path d="M167 298 L167 266 Q167 257 180 252 Q193 257 193 266 L193 298 Z" fill="${theme.windowGlow}" opacity="${theme.windowGlowOpacity * 0.65}"/>
            </g>

            <!-- Soft horizon ground line -->
            <rect x="52" y="297" width="256" height="5" rx="2.5" fill="${theme.horizonColor}"/>
            <ellipse cx="180" cy="306" rx="112" ry="4.5" fill="${theme.shadowColor}" opacity="0.1"/>
          </svg>
        </div>
      </div>`;
  }

  root.AvatarRig = {
    renderScene,
    renderPrayerScene,
    applyAppearance,
    tintAppearancePixels,
    applyHoodieTint,
    tintHoodiePixels,
    HOODIE_PALETTES,
    SCENE_PRIMARY,
    SCENE_FALLBACK,
    setReaction,
    setEnvironment,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
