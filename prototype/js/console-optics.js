/* Static Optical Glass Baker for LUTIE OS Console (Single-Path Edge-Lit Acrylic / Quartz).
   Replaces heavy runtime `backdrop-filter: blur(...)` and full-screen SVG `blur()` filters
   with once-per-shape offscreen 2D Canvas optical plates aligned with the 3D MAP cutaway's
   luminous glacier-cyan architectural glass language AND glass.js key light (KEY = [-0.5, -0.72]):
     1. Zero misaligned secondary highlight paths: EVERY edge glow, crisp rim, and directional
        specular hotspot strokes the EXACT SAME `outerP` Path2D (0.00px drift guaranteed!).
     2. Uniform thick-glass inner bevel: derived mathematically from `outerP` via clipped
        normal-band punching (zero hand-typed duplicate Bezier drift on pinched waists/curves!).
     3. Luminous marine-teal optical body + tight edge-lit cyan-white optical scatter (4-5px)
        + crisp ice-white directional specular hotspots + subtle opposite caustic bounce.
     4. Optional recessed MAP bay ("凹槽") with smooth dock cutout behind floating bottom pill.
   Runtime rendering cost = plain static 2D bitmaps (0 backdrop-filter, 0 SVG blur). */
(function (L) {
  'use strict';

  const PAD = 28; // canvas padding around shape for clean outer contact shadow + tight optical scatter
  let grainTile;

  function getGrainTile() {
    if (grainTile) return grainTile;
    grainTile = document.createElement('canvas');
    grainTile.width = grainTile.height = 128;
    const ctx = grainTile.getContext('2d');
    const pixels = ctx.createImageData(128, 128);
    let seed = 0x51ae37;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const level = seed >>> 24;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = level;
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    return grainTile;
  }

  function makeCanvas(w, h, ratio) {
    const c = document.createElement('canvas');
    c.width = Math.round((w + PAD * 2) * ratio);
    c.height = Math.round((h + PAD * 2) * ratio);
    c.style.left = `${-PAD}px`;
    c.style.top = `${-PAD}px`;
    c.style.width = `${w + PAD * 2}px`;
    c.style.height = `${h + PAD * 2}px`;
    return c;
  }

  /**
   * Builds a mathematically exact parallel inner hairline at uniform distance `inset` inside `pathP`
   * using a temporary scratch canvas (`2*(inset+thickness)` stroke minus `2*inset` stroke inside clip).
   * Guarantees zero curve drift around pinched waists, tight corners, and asymmetric crests.
   */
  function drawUniformInnerBevel(ctx, pathP, w, h, ratio, inset, thickness, alphaTop, alphaMid, alphaBot) {
    const sc = document.createElement('canvas');
    sc.width = Math.round((w + PAD * 2) * ratio);
    sc.height = Math.round((h + PAD * 2) * ratio);
    const sctx = sc.getContext('2d');
    sctx.scale(ratio, ratio);
    sctx.translate(PAD, PAD);

    sctx.save();
    sctx.clip(pathP);
    sctx.lineJoin = 'round';
    sctx.lineCap = 'round';
    sctx.strokeStyle = '#fff';
    sctx.lineWidth = (inset + thickness) * 2;
    sctx.stroke(pathP);

    sctx.globalCompositeOperation = 'destination-out';
    sctx.lineWidth = inset * 2;
    sctx.stroke(pathP);

    sctx.globalCompositeOperation = 'source-in';
    const g = sctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `rgba(224, 249, 255, ${alphaTop})`);
    g.addColorStop(0.46, `rgba(148, 224, 248, ${alphaMid})`);
    g.addColorStop(0.74, `rgba(148, 224, 248, ${(alphaMid * 0.85).toFixed(3)})`);
    g.addColorStop(1, `rgba(204, 244, 255, ${alphaBot})`);
    sctx.fillStyle = g;
    sctx.fillRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
    sctx.restore();

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sc, 0, 0);
    ctx.restore();
  }

  /**
   * Strokes `pathP` cleanly on a scratch layer and softly feathers out a horizontal dock cutout
   * (so MAP's recessed bay lower lip breaks cleanly around the floating bottom pill instead of
   * cutting behind its text).
   */
  function drawBayStrokesWithCutout(ctx, w, h, ratio, bay) {
    const sc = document.createElement('canvas');
    sc.width = Math.round((w + PAD * 2) * ratio);
    sc.height = Math.round((h + PAD * 2) * ratio);
    const sctx = sc.getContext('2d');
    sctx.scale(ratio, ratio);
    sctx.translate(PAD, PAD);

    const bayP = new Path2D(bay.outer);

    // Tight luminous optical scatter along the recessed lip
    sctx.save();
    const glowG = sctx.createLinearGradient(0, 150, w * 0.15, 890);
    glowG.addColorStop(0, 'rgba(116, 226, 255, 0.16)');
    glowG.addColorStop(0.5, 'rgba(98, 212, 246, 0.10)');
    glowG.addColorStop(1, 'rgba(138, 236, 255, 0.28)');
    sctx.strokeStyle = glowG;
    sctx.lineWidth = 4.5;
    sctx.filter = 'blur(2.2px)';
    sctx.stroke(bayP);
    sctx.restore();

    // Crisp physical recessed lip rim (aligned with MAP's ice-cyan architectural lines)
    const rimG = sctx.createLinearGradient(0, 150, w * 0.15, 890);
    rimG.addColorStop(0, 'rgba(182, 238, 255, 0.34)');
    rimG.addColorStop(0.38, 'rgba(142, 220, 246, 0.20)');
    rimG.addColorStop(0.75, 'rgba(184, 238, 255, 0.32)');
    rimG.addColorStop(1, 'rgba(228, 250, 255, 0.54)');
    sctx.strokeStyle = rimG;
    sctx.lineWidth = 1.2;
    sctx.stroke(bayP);

    // Subtle uniform inner wall inside bay
    drawUniformInnerBevel(sctx, bayP, w, h, ratio, 7, 0.85, 0.14, 0.08, 0.16);

    // Softly punch out the dock window behind `.map__views` so the bay lip stops cleanly at its shoulders
    if (bay.dockCutout) {
      const { x, y, width, height, feather = 36 } = bay.dockCutout;
      sctx.save();
      sctx.globalCompositeOperation = 'destination-out';
      const cutG = sctx.createLinearGradient(x - feather, 0, x + width + feather, 0);
      const fRatio = feather / (width + feather * 2);
      cutG.addColorStop(0, 'rgba(0,0,0,0)');
      cutG.addColorStop(fRatio, 'rgba(0,0,0,1)');
      cutG.addColorStop(1 - fRatio, 'rgba(0,0,0,1)');
      cutG.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = cutG;
      sctx.fillRect(x - feather, y, width + feather * 2, height);
      sctx.restore();
    }

    if (bay.tickD) {
      const tickP = new Path2D(bay.tickD);
      sctx.strokeStyle = 'rgba(196, 242, 255, 0.42)';
      sctx.lineWidth = 0.95;
      sctx.stroke(tickP);
    }
    if (bay.dots) {
      sctx.strokeStyle = 'rgba(218, 248, 255, 0.62)';
      sctx.lineWidth = 1;
      for (const [dx, dy] of bay.dots) {
        sctx.beginPath();
        sctx.arc(dx, dy, 2.6, 0, Math.PI * 2);
        sctx.stroke();
      }
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sc, 0, 0);
    ctx.restore();
  }

  // The inner contour belongs to the page that obscures it. The outer glass is shared.
  function bakeInset(cfg) {
    const ratio = cfg.ratio;
    const canvas = makeCanvas(cfg.w, cfg.h, ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.translate(PAD, PAD);
    // 3. Optional recessed MAP bay ("凹槽"): slightly deeper calm optical well + physically lit lip with dock cutout
    if (cfg.bay) {
      const bayP = new Path2D(cfg.bay.outer);
      ctx.save();
      ctx.clip(bayP);
      const wellTint = ctx.createLinearGradient(0, 145, 0, 890);
      wellTint.addColorStop(0, 'rgba(2, 14, 24, 0.28)');
      wellTint.addColorStop(0.2, 'rgba(4, 20, 34, 0.08)');
      wellTint.addColorStop(0.84, 'rgba(4, 22, 36, 0.08)');
      wellTint.addColorStop(1, 'rgba(8, 34, 52, 0.20)');
      ctx.fillStyle = wellTint;
      ctx.fill(bayP);
      // Recessed top-left occlusion shadow cast inside the carved glass wall
      ctx.strokeStyle = 'rgba(1, 10, 18, 0.56)';
      ctx.lineWidth = 10;
      ctx.filter = 'blur(5px)';
      ctx.translate(2, 4);
      ctx.stroke(bayP);
      ctx.restore();

      drawBayStrokesWithCutout(ctx, cfg.w, cfg.h, ratio, cfg.bay);
    }

    // 4. Optional explicit panoramic inner contour (e.g. `webInner` on WEB/ARCHIVE backplane)
    //    OR mathematically uniform parallel inner bevel derived directly from `outerP` (for 3D wings!)
    if (cfg.inner) {
      const innerP = new Path2D(cfg.inner);
      const wg = ctx.createLinearGradient(0, 0, cfg.w, cfg.h);
      wg.addColorStop(0, 'rgba(214, 248, 255, 0.30)');
      wg.addColorStop(0.38, 'rgba(132, 220, 246, 0.14)');
      wg.addColorStop(0.72, 'rgba(132, 220, 246, 0.14)');
      wg.addColorStop(1, 'rgba(196, 242, 255, 0.26)');
      ctx.strokeStyle = wg;
      ctx.lineWidth = 0.95;
      ctx.stroke(innerP);
    }
    return canvas;
  }

  /**
   * Bakes one luminous, edge-lit optical glass plate into a static transparent Canvas.
   * ALL highlights, edge scatter, and uniform inner bevels derive from the single `outer` Path2D.
   */
  function bakePlate(cfg) {
    const ratio = cfg.ratio || 2;
    const canvas = makeCanvas(cfg.w, cfg.h, ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.translate(PAD, PAD);

    const outerP = new Path2D(cfg.outer);

    // 1. Tight exterior contact shadow (punched cleanly outside outerP)
    if (cfg.shadow) {
      const [sBlur, sOx, sOy, sAlpha] = cfg.shadow;
      ctx.save();
      ctx.shadowColor = `rgba(1, 9, 18, ${sAlpha})`;
      ctx.shadowBlur = sBlur;
      ctx.shadowOffsetX = sOx;
      ctx.shadowOffsetY = sOy;
      ctx.fillStyle = 'rgba(0, 0, 0, 1)';
      ctx.fill(outerP);
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.fill(outerP);
      ctx.restore();
    }

    // 2. Clear luminous marine-teal glass tint + internal edge-lit thickness sheen (clipped inside outerP)
    ctx.save();
    ctx.clip(outerP);

    if (cfg.tint) {
      const [t0, t1, t2] = cfg.tint;
      const bg = ctx.createLinearGradient(0, 0, cfg.w * 0.22, cfg.h);
      bg.addColorStop(0, t0);
      bg.addColorStop(0.5, t1);
      bg.addColorStop(1, t2);
      ctx.fillStyle = bg;
      ctx.fill(outerP);
    }

    if (cfg.centerClear > 0) {
      ctx.save();
      ctx.translate(cfg.w / 2, cfg.h / 2);
      ctx.scale(cfg.w * .48, cfg.h * .44);
      const clear = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      clear.addColorStop(0, `rgba(0, 0, 0, ${cfg.centerClear})`);
      clear.addColorStop(1, 'transparent');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = clear;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }

    // Subtle deep-marine glass edge absorption (gives edges real density without turning black)
    if (cfg.edgeAbsorb > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(3, 20, 34, ${(cfg.edgeAbsorb * 0.42).toFixed(3)})`;
      ctx.lineWidth = cfg.edgeWidth || 28;
      ctx.filter = 'blur(8px)';
      ctx.stroke(outerP);
      ctx.restore();
    }

    // Subtle internal edge-lit cyan-ice dispersion right inside the glass wall (echoes MAP's glowing acrylic edges)
    if (cfg.innerEdgeLight > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(128, 232, 255, ${cfg.innerEdgeLight.toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.filter = 'blur(4px)';
      ctx.stroke(outerP);
      ctx.restore();
    }

    // Luminous cool overhead glacier-light grazing across upper-left glass face
    if (cfg.sheenAlpha > 0) {
      const sg = ctx.createRadialGradient(
        cfg.w * 0.2, cfg.h * 0.02, 8,
        cfg.w * 0.28, cfg.h * 0.14, Math.max(cfg.w, cfg.h) * 0.72
      );
      sg.addColorStop(0, `rgba(184, 242, 255, ${cfg.sheenAlpha.toFixed(3)})`);
      sg.addColorStop(0.45, `rgba(116, 218, 246, ${(cfg.sheenAlpha * 0.34).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(116, 218, 246, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, cfg.w, cfg.h);
    }

    if (cfg.grainAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = cfg.grainAlpha;
      ctx.fillStyle = ctx.createPattern(getGrainTile(), 'repeat');
      ctx.fillRect(0, 0, cfg.w, cfg.h);
      ctx.restore();
    }

    // Plate-specific relief is baked behind the inner bevel, inside the same outer cut.
    if (cfg.drawInterior) {
      ctx.save();
      cfg.drawInterior(ctx, outerP);
      ctx.restore();
    }

    if (cfg.uniformBevel) {
      const b = cfg.uniformBevel;
      drawUniformInnerBevel(
        ctx, outerP, cfg.w, cfg.h, ratio,
        b.inset || 9, b.thickness || 0.95,
        b.alphaTop ?? 0.34, b.alphaMid ?? 0.16, b.alphaBot ?? 0.26
      );
    }

    ctx.restore(); // end interior clip

    // 5. Tight Optical Edge-Lit Scatter along the EXACT `outerP` (aligned with MAP's glowing crystal edges — zero neon mud!)
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const scatterG = ctx.createLinearGradient(0, 0, cfg.w * 0.92, cfg.h);
    const sBoost = cfg.scatterStrength ?? 1;
    scatterG.addColorStop(0, `rgba(148, 238, 255, ${(0.44 * sBoost).toFixed(3)})`);
    scatterG.addColorStop(0.3, `rgba(110, 222, 252, ${(0.26 * sBoost).toFixed(3)})`);
    scatterG.addColorStop(0.55, `rgba(96, 212, 246, ${(0.20 * sBoost).toFixed(3)})`);
    scatterG.addColorStop(0.84, `rgba(116, 226, 252, ${(0.24 * sBoost).toFixed(3)})`);
    scatterG.addColorStop(1, `rgba(164, 242, 255, ${(0.36 * sBoost).toFixed(3)})`);
    ctx.strokeStyle = scatterG;
    ctx.lineWidth = cfg.scatterWidth || 5.2;
    ctx.filter = 'blur(2.4px)';
    ctx.stroke(outerP);
    ctx.restore();

    // 6. Delicate Dark Exterior Contrast Rim underneath the crisp main optical edge
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(1, 10, 18, ${cfg.darkRimAlpha ?? .36})`;
    ctx.lineWidth = 2.4;
    ctx.stroke(outerP);
    ctx.restore();

    // 7. Directional optical edge along the original cut.
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const rimG = ctx.createLinearGradient(0, 0, cfg.w * 0.92, cfg.h);
    const rim = cfg.rimStops ?? [.84, .52, .30, .42, .64];
    rimG.addColorStop(0, `rgba(232, 252, 255, ${rim[0]})`);
    rimG.addColorStop(0.22, `rgba(176, 240, 255, ${rim[1]})`);
    rimG.addColorStop(0.52, `rgba(134, 222, 248, ${rim[2]})`);
    rimG.addColorStop(0.8, `rgba(168, 236, 255, ${rim[3]})`);
    rimG.addColorStop(1, `rgba(218, 248, 255, ${rim[4]})`);
    ctx.strokeStyle = rimG;
    ctx.lineWidth = cfg.rimWidth || 1.3;
    ctx.stroke(outerP);
    ctx.restore();

    // 8. Directional Specular Hotspots & Caustic Bounces — ALL stroked directly on `outerP` via RadialGradients!
    //    Mathematically 0.00px alignment error (zero double-track lines anywhere!).
    if (cfg.hotspots) {
      for (const hs of cfg.hotspots) {
        const rgb = hs.color || '240, 253, 255';
        const alpha = hs.alpha ?? 0.9;
        const r = hs.r || 220;
        const rg = ctx.createRadialGradient(hs.x, hs.y, 0, hs.x, hs.y, r);
        rg.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
        rg.addColorStop(0.45, `rgba(${rgb}, ${(alpha * 0.56).toFixed(3)})`);
        rg.addColorStop(0.8, `rgba(${rgb}, ${(alpha * 0.16).toFixed(3)})`);
        rg.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        if (hs.glow > 0) {
          const gg = ctx.createRadialGradient(hs.x, hs.y, 0, hs.x, hs.y, r * 1.05);
          gg.addColorStop(0, `rgba(${hs.glowColor || '146, 238, 255'}, ${hs.glow.toFixed(3)})`);
          gg.addColorStop(0.55, `rgba(${hs.glowColor || '146, 238, 255'}, ${(hs.glow * 0.38).toFixed(3)})`);
          gg.addColorStop(1, `rgba(${hs.glowColor || '146, 238, 255'}, 0)`);
          ctx.strokeStyle = gg;
          ctx.lineWidth = (hs.width || 1.65) * 3.8;
          ctx.filter = 'blur(2.4px)';
          ctx.stroke(outerP);
          ctx.filter = 'none';
        }
        ctx.strokeStyle = rg;
        ctx.lineWidth = hs.width || 1.65;
        ctx.stroke(outerP);
        ctx.restore();
      }
    }

    return canvas;
  }

  L.ConsoleOptics = { bakePlate, bakeInset, PAD };
})(window.Lutie);
