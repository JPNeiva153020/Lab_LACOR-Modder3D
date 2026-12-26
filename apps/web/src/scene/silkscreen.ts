import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * High-resolution 2048x1592 Arduino Uno R3 top silkscreen.
 * Coordinates map linearly: u = (x + 34.3)/68.6, v_canvas = (z + 26.7)/53.4.
 */
export function getArduinoUnoSilkscreen(): THREE.CanvasTexture {
  return makeTexture('uno_r3_hd_v3', 2048, 1592, (ctx, w, h) => {
    const mmToX = (xMm: number) => ((xMm + 34.3) / 68.6) * w;
    const mmToY = (zMm: number) => ((zMm + 26.7) / 53.4) * h;

    // Classic Arduino Uno teal solder mask
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0a6c7e');
    grad.addColorStop(0.5, '#085e6f');
    grad.addColorStop(1, '#064e5c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Realistic copper routing traces under solder mask
    ctx.strokeStyle = 'rgba(34, 158, 178, 0.42)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 12; i++) {
      const sx = mmToX(-10.16 + i * 2.54);
      ctx.beginPath();
      ctx.moveTo(sx, mmToY(-22.5));
      ctx.lineTo(sx, mmToY(-14.0));
      ctx.lineTo(sx + (i < 6 ? 70 : -40), mmToY(-3.0));
      ctx.lineTo(mmToX(-6 + i * 2.4), mmToY(6.5));
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const sx = mmToX(10.16 + i * 2.54);
      ctx.beginPath();
      ctx.moveTo(sx, mmToY(22.5));
      ctx.lineTo(sx, mmToY(15.0));
      ctx.lineTo(sx - 35, mmToY(11.5));
      ctx.stroke();
    }

    // Fine white silkscreen perimeter border
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    // Header grouping white bars (authentic Uno R3 style)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(mmToX(-12.7), mmToY(-17.8), mmToX(19.5) - mmToX(-12.7), 6);
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DIGITAL (PWM ~)', mmToX(4.0), mmToY(-14.6));

    ctx.fillRect(mmToX(-11.0), mmToY(17.5), mmToX(6.2) - mmToX(-11.0), 6);
    ctx.fillText('POWER', mmToX(-2.4), mmToY(16.2));

    ctx.fillRect(mmToX(9.2), mmToY(17.5), mmToX(24.0) - mmToX(9.2), 6);
    ctx.fillText('ANALOG IN', mmToX(16.6), mmToY(16.2));

    // Individual Top Pin Labels (crisp, non-overlapping)
    const topLabels: Array<[string, number]> = [
      ['GND', -12.7], ['13', -10.16], ['12', -7.62], ['~11', -5.08],
      ['~10', -2.54], ['~9', 0], ['8', 2.54], ['7', 6.35],
      ['~6', 8.89], ['~5', 11.43], ['4', 13.97], ['~3', 16.51], ['2', 19.05], ['TX1', 21.59], ['RX0', 24.13],
    ];
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'right';
    for (const [label, xMm] of topLabels) {
      ctx.save();
      ctx.translate(mmToX(xMm) + 10, mmToY(-21.8));
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    // Individual Bottom Pin Labels
    const botLabels: Array<[string, number]> = [
      ['IOREF', -10.16], ['3.3V', -5.08], ['5V', -2.54], ['GND', 0],
      ['GND', 2.54], ['VIN', 5.08],
      ['A0', 10.16], ['A1', 12.7], ['A2', 15.24], ['A3', 17.78], ['A4', 20.32], ['A5', 22.86],
    ];
    ctx.textAlign = 'left';
    for (const [label, xMm] of botLabels) {
      ctx.save();
      ctx.translate(mmToX(xMm) + 10, mmToY(21.8));
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    // Center-right clean UNO R3 branding (clear of crystal and DIP-28!)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 72px Inter, sans-serif';
    ctx.fillText('UNO', mmToX(1.5), mmToY(-6.0));
    ctx.font = 'bold 34px monospace';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('R3', mmToX(16.8), mmToY(-6.0));

    // LACOR badge box
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mmToX(1.5), mmToY(-4.2), 340, 40);
    ctx.fillStyle = '#064e5c';
    ctx.font = 'bold 25px monospace';
    ctx.fillText('LACOR · ATMEGA328P', mmToX(2.2), mmToY(-2.4));

    // LED silkscreen labels
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('L', mmToX(-7.2), mmToY(-13.1));
    ctx.fillText('TX', mmToX(-7.2), mmToY(-9.6));
    ctx.fillText('RX', mmToX(-7.2), mmToY(-6.1));
    ctx.fillText('ON', mmToX(22.2), mmToY(-8.0));
    ctx.fillText('ICSP', mmToX(26.5), mmToY(5.8));
    ctx.fillText('RESET', mmToX(-28.5), mmToY(-16.0));
  });
}

export function getDipChipTexture(): THREE.CanvasTexture {
  return makeTexture('atmega328p_top_v2', 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1d2128';
    ctx.fillRect(0, 0, w, h);

    // Pin 1 semicircular notch on left edge
    ctx.fillStyle = '#0f1216';
    ctx.beginPath();
    ctx.arc(0, h / 2, 22, -Math.PI / 2, Math.PI / 2);
    ctx.fill();

    // Laser-etched IC markings
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('ATMEL', 52, 46);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('ATMEGA328P-PU', 52, 82);
    ctx.fillStyle = '#64748b';
    ctx.font = '18px monospace';
    ctx.fillText('35473D  2648', 52, 108);
  });
}

export function getMg995LabelTexture(): THREE.CanvasTexture {
  return makeTexture('mg995_label_v2', 512, 256, (ctx, w, h) => {
    // Deep metallic blue + silver border label (iconic TowerPro MG995 look)
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#0f3d7a';
    ctx.fillRect(14, 14, w - 28, h - 28);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    // Top silver band
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(14, 14, w - 28, 56);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.fillText('LACOR PRO', 34, 54);
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#0369a1';
    ctx.fillText('DIGI HI-TORQUE', 278, 50);

    // Big model name
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px Inter, sans-serif';
    ctx.fillText('MG995', 34, 162);

    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('METAL GEAR · 10 kgf·cm @ 6V', 34, 214);
  });
}

export function getEspShieldTexture(): THREE.CanvasTexture {
  return makeTexture('esp32_s3_shield_v2', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8d1dc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ESP32-S3', w / 2, 92);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('LoRa SX1262', w / 2, 132);
    ctx.fillStyle = '#475569';
    ctx.font = '16px monospace';
    ctx.fillText('915MHz · 3.3V', w / 2, 168);
  });
}

export function getHeltecSilkscreen(): THREE.CanvasTexture {
  return makeTexture('heltec_v3_pcb_v2', 1024, 520, (ctx, w, h) => {
    ctx.fillStyle = '#1f242d';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    const mmToX = (mm: number) => ((mm + 25.1) / 50.2) * w;
    const topLabels = ['GND', '3V3', '4', '5', '17', '18', '35', '41', '42'];
    const botLabels = ['5V', 'GND', '1', '2', '3', '6', '7', '19', '20'];
    const startX = -((topLabels.length - 1) * 2.54) / 2;

    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'center';
    topLabels.forEach((lbl, i) => {
      const x = mmToX(startX + i * 2.54);
      // ENIG gold pad ring
      ctx.beginPath();
      ctx.arc(x, 48, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#d4af37';
      ctx.fill();
      ctx.fillStyle = lbl === '17' || lbl === '18' || lbl === '41' || lbl === '42' ? '#fbbf24' : '#f8fafc';
      ctx.fillText(lbl, x, 92);
    });
    botLabels.forEach((lbl, i) => {
      const x = mmToX(startX + i * 2.54);
      ctx.beginPath();
      ctx.arc(x, h - 48, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#d4af37';
      ctx.fill();
      ctx.fillStyle = lbl === '5V' ? '#f87171' : '#f8fafc';
      ctx.fillText(lbl, x, h - 78);
    });

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('HELTEC LoRa 32 V3', w - 28, h / 2 + 6);
  });
}

export function getHeltecOledTexture(line1: string): THREE.CanvasTexture {
  return makeTexture(`heltec_oled_v2_${line1}`, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#04070c';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(line1.slice(0, 16), 28, 66);

    ctx.fillStyle = '#f0f9ff';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('TEMP: 4.2 C  [OK]', 28, 128);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '24px monospace';
    ctx.fillText('LoRa 915MHz · I2C 3V3', 28, 182);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('● RSSI -62 dBm', 28, 226);
  });
}

export function getSht31Silkscreen(): THREE.CanvasTexture {
  return makeTexture('sht31_v2', 512, 370, (ctx, w, h) => {
    ctx.fillStyle = '#5c2678';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SHT31-D', w / 2, 68);
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('I2C 0x44 · 2.15-5.5V', w / 2, 102);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px monospace';
    const labels = ['VIN', 'GND', 'SCL', 'SDA'];
    const xs = [108, 206, 306, 404];
    labels.forEach((lbl, i) => {
      ctx.fillText(lbl, xs[i], h - 78);
    });
  });
}

export function getBreadboardTexture(): THREE.CanvasTexture {
  return makeTexture('breadboard_400_v2', 1024, 688, (ctx, w, h) => {
    ctx.fillStyle = '#eef1f5';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Crisp power rail stripes (Red + / Blue -)
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(72, 30, w - 144, 5);
    ctx.fillRect(72, h - 106, w - 144, 5);

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(72, 102, w - 144, 5);
    ctx.fillRect(72, h - 34, w - 144, 5);

    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = '#dc2626';
    ctx.fillText('+', 36, 44);
    ctx.fillText('+', 36, h - 94);
    ctx.fillStyle = '#2563eb';
    ctx.fillText('-', 38, 112);
    ctx.fillText('-', 38, h - 24);

    // Subtle recessed center channel shadow
    ctx.fillStyle = '#dce2ea';
    ctx.fillRect(22, h / 2 - 18, w - 44, 36);

    // Column numbers
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    for (const col of [1, 5, 10, 15, 20, 25, 30]) {
      const mmX = -((30 - 1) * 2.54) / 2 + (col - 1) * 2.54;
      const px = ((mmX + 41) / 82) * w;
      ctx.fillText(String(col), px, 134);
      ctx.fillText(String(col), px, h - 122);
    }

    // Row letters a-e / f-j on left margin
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px monospace';
    const topRows = ['a', 'b', 'c', 'd', 'e'];
    const botRows = ['f', 'g', 'h', 'i', 'j'];
    topRows.forEach((r, idx) => {
      const z = -13.97 + idx * 2.54;
      const py = ((z + 27.5) / 55) * h + 5;
      ctx.fillText(r, 24, py);
      ctx.fillText(r, w - 34, py);
    });
    botRows.forEach((r, idx) => {
      const z = 3.81 + idx * 2.54;
      const py = ((z + 27.5) / 55) * h + 5;
      ctx.fillText(r, 24, py);
      ctx.fillText(r, w - 34, py);
    });
  });
}

/**
 * Crisp cached pill badge texture for 2D technical overlays (Ohm value, LED +/-, pin tags).
 */
export function getBadgeTexture(
  text: string,
  bg = '#0f172a',
  fg = '#f8fafc',
  border = '#38bdf8',
): THREE.CanvasTexture {
  const key = `badge_${text}_${bg}_${fg}_${border}`;
  return makeTexture(key, 256, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const r = 18;
    ctx.beginPath();
    ctx.moveTo(r + 4, 4);
    ctx.lineTo(w - r - 4, 4);
    ctx.quadraticCurveTo(w - 4, 4, w - 4, r + 4);
    ctx.lineTo(w - 4, h - r - 4);
    ctx.quadraticCurveTo(w - 4, h - 4, w - r - 4, h - 4);
    ctx.lineTo(r + 4, h - 4);
    ctx.quadraticCurveTo(4, h - 4, 4, h - r - 4);
    ctx.lineTo(4, r + 4);
    ctx.quadraticCurveTo(4, 4, r + 4, 4);
    ctx.closePath();

    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = 'bold 48px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
}

/**
 * Top-down technical engraving plate for Servo MG995 in 2D orthographic view.
 */
export function getMg995Top2dTexture(): THREE.CanvasTexture {
  return makeTexture('mg995_top_2d_v1', 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#242b36';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(16, 16, w - 32, 18);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MG995', w / 2, 118);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('10 kgf·cm · METAL', w / 2, 198);
  });
}

/**
 * Subtle FR4 fiberglass micro-weave bump map for realistic PCB surface sheen.
 */
export function getFr4MicroBumpTexture(): THREE.CanvasTexture {
  const tex = makeTexture('fr4_micro_bump_v1', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const alt = ((x + y) / 4) % 2 === 0;
        ctx.fillStyle = alt ? '#969696' : '#6c6c6c';
        ctx.fillRect(x, y, 2, 4);
        ctx.fillStyle = alt ? '#6f6f6f' : '#929292';
        ctx.fillRect(x + 2, y, 2, 2);
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 8);
  return tex;
}

/**
 * Fine matte ABS plastic micro-grain bump map for breadboard and servo housings.
 */
export function getMattePlasticGrainTexture(): THREE.CanvasTexture {
  const tex = makeTexture('matte_abs_grain_v1', 128, 128, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    let seed = 1337;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = 112 + ((seed >>> 24) % 32);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

/**
 * Crisp D-shaped 2D technical LED top graphic with flat cathode side (+X)
 * and compact '+' / '-' polarity marks tucked INSIDE the LED body (zero overlap on neighboring holes!).
 */
export function getLed2dTechnicalTexture(colorHex: string, burning: boolean): THREE.CanvasTexture {
  return makeTexture(`led_2d_tech_${colorHex}_${burning ? 'burn' : 'ok'}`, 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const r = 104;
    const flatX = cx + 80; // Authentic flat cathode edge on +X

    // Clip to authentic D-shaped LED rim
    ctx.save();
    ctx.beginPath();
    const angle = Math.acos((flatX - cx) / r);
    ctx.arc(cx, cy, r, angle, Math.PI * 2 - angle, false);
    ctx.closePath();

    // Rich radial gradient lens
    const grad = ctx.createRadialGradient(cx - 18, cy - 18, 12, cx, cy, r);
    grad.addColorStop(0, burning ? '#fff1f2' : '#ffffff');
    grad.addColorStop(0.28, burning ? '#ff2222' : colorHex);
    grad.addColorStop(1, burning ? '#7f1d1d' : '#1e293b');
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp dark outer rim + bright flat cathode indicator line
    ctx.lineWidth = 10;
    ctx.strokeStyle = burning ? '#ef4444' : '#0f172a';
    ctx.stroke();
    ctx.restore();

    // Flat cathode edge highlight
    ctx.beginPath();
    ctx.moveTo(flatX, cy - Math.sin(angle) * r + 4);
    ctx.lineTo(flatX, cy + Math.sin(angle) * r - 4);
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#f8fafc';
    ctx.stroke();

    // Subtle '+' on left (Anode) and '-' on right (Cathode) tucked neatly inside the lens
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', cx - 50, cy + 2);
    ctx.fillText('−', cx + 42, cy + 2);
  });
}

/**
 * Top cap silkscreen for Piezo Buzzer 5V Active.
 */
export function getBuzzerTopTexture(): THREE.CanvasTexture {
  return makeTexture('buzzer_5v_top_v1', 256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, w, h);

    // Subtle outer bevel ring
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Central acoustic port
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#090b0f';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // '+' polarity marker on left (-X)
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', cx - 64, cy + 2);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('LACOR 5V', cx, cy - 68);
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('PIEZO', cx, cy + 70);
  });
}

/**
 * Live 128x64 I2C OLED SSD1306 display texture (top yellow 16px band + cyan main matrix).
 */
export function getOledSsd1306Texture(
  line1: string,
  line2: string,
  line3: string,
): THREE.CanvasTexture {
  const key = `oled_ssd1306_${line1}_${line2}_${line3}`;
  return makeTexture(key, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#03060a';
    ctx.fillRect(0, 0, w, h);

    // Subtle pixel scanlines
    ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }

    // Classic dual-color SSD1306 yellow header zone
    ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
    ctx.fillRect(0, 0, w, 66);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'left';
    ctx.fillText((line1 || 'LACOR ROBOT').slice(0, 18), 22, 46);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, 72);
    ctx.lineTo(w - 16, 72);
    ctx.stroke();

    // Cyan body zone
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 34px monospace';
    ctx.fillText((line2 || 'DIST: 28 cm').slice(0, 18), 22, 140);

    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 30px monospace';
    ctx.fillText((line3 || 'MOTOR: READY').slice(0, 18), 22, 206);
  });
}

/**
 * Ultrasonic HC-SR04 front blue PCB silkscreen.
 */
export function getHcsr04Silkscreen(): THREE.CanvasTexture {
  return makeTexture('hcsr04_pcb_v1', 512, 240, (ctx, w, h) => {
    ctx.fillStyle = '#0c4a8a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(248,250,252,0.75)';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HC-SR04', w / 2, 44);
    ctx.font = 'bold 24px monospace';
    ctx.fillText('T', 96, 44);
    ctx.fillText('R', w - 96, 44);

    // Bottom pin labels: VCC TRIG ECHO GND
    const labels = ['VCC', 'TRIG', 'ECHO', 'GND'];
    const xs = [w * 0.415, w * 0.472, w * 0.528, w * 0.585];
    ctx.font = 'bold 17px monospace';
    labels.forEach((l, i) => {
      ctx.fillText(l, xs[i], h - 24);
    });
  });
}

/**
 * L298N Dual H-Bridge red PCB silkscreen.
 */
export function getL298nSilkscreen(): THREE.CanvasTexture {
  return makeTexture('l298n_pcb_v1', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(254,226,226,0.75)';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('L298N', w / 2, 74);
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = '#fecaca';
    ctx.fillText('DUAL H-BRIDGE · 2A', w / 2, 104);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('OUT1  OUT2', 92, 238);
    ctx.fillText('OUT3  OUT4', w - 92, 238);
    ctx.fillText('+12V  GND  +5V', 148, h - 78);
    ctx.fillText('IN1 IN2 IN3 IN4', 364, h - 78);
  });
}

/**
 * 4-Channel Bidirectional Logic Level Shifter 5V <-> 3.3V silkscreen.
 */
export function getLevelShifterSilkscreen(): THREE.CanvasTexture {
  return makeTexture('level_shifter_v1', 256, 214, (ctx, w, h) => {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HV  HV1 HV2 GND', w / 2, 34);
    ctx.fillText('LV  LV1 LV2 GND', w / 2, h - 20);
    ctx.fillStyle = '#bfdbfe';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('5V ↔ 3.3V', w / 2, h / 2 + 8);
  });
}
