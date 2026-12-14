import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeTexture(key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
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
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getArduinoUnoSilkscreen(): THREE.CanvasTexture {
  return makeTexture('uno_r3_v1', 1024, 796, (ctx, w, h) => {
    // PCB solder mask (authentic teal-blue)
    ctx.fillStyle = '#0b5c6b';
    ctx.fillRect(0, 0, w, h);

    // Subtle copper trace lines
    ctx.strokeStyle = '#127385';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(260 + i * 32, 80);
      ctx.lineTo(260 + i * 32, 220);
      ctx.lineTo(310 + i * 24, 340);
      ctx.stroke();
    }

    // Perimeter silkscreen frame
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // LACOR / UNO R3 branding
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px Inter, sans-serif';
    ctx.fillText('UNO R3', 485, 290);
    ctx.font = 'bold 19px monospace';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('ATMEGA328P · 5V LOGIC', 485, 324);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DIGITAL (PWM ~)', 420, 128);
    ctx.fillText('POWER', 345, 675);
    ctx.fillText('ANALOG IN', 670, 675);

    // Top pin labels (mapped proportionally to 68.6 mm width)
    const mmToX = (mm: number) => ((mm + 34.3) / 68.6) * w;
    const topLabels: Array<[string, number]> = [
      ['GND', -12.7], ['13', -10.16], ['12', -7.62], ['~11', -5.08],
      ['~10', -2.54], ['~9', 0], ['8', 2.54], ['7', 6.35],
      ['~6', 8.89], ['~5', 11.43], ['4', 13.97], ['~3', 16.51], ['2', 19.05],
    ];
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    for (const [label, xMm] of topLabels) {
      ctx.save();
      ctx.translate(mmToX(xMm), 108);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(label, 0, 6);
      ctx.restore();
    }

    // Bottom pin labels
    const botLabels: Array<[string, number]> = [
      ['IOREF', -10.16], ['3.3V', -5.08], ['5V', -2.54], ['GND', 0],
      ['GND', 2.54], ['VIN', 5.08],
      ['A0', 10.16], ['A1', 12.7], ['A2', 15.24], ['A3', 17.78], ['A4', 20.32], ['A5', 22.86],
    ];
    for (const [label, xMm] of botLabels) {
      ctx.save();
      ctx.translate(mmToX(xMm), 695);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(label, 0, 6);
      ctx.restore();
    }

    // LED silkscreen markers
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('L', 350, 215);
    ctx.fillText('TX', 350, 250);
    ctx.fillText('RX', 350, 285);
    ctx.fillText('ON', 770, 250);

    // Mounting hole rings
    const holes: Array<[number, number]> = [
      [-20.3, -24.1], [31.7, -19.0], [31.7, 8.9], [-19.0, 24.1],
    ];
    for (const [hx, hz] of holes) {
      const cx = mmToX(hx);
      const cy = ((hz + 26.7) / 53.4) * h;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#d4af37';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
    }
  });
}

export function getHeltecSilkscreen(): THREE.CanvasTexture {
  return makeTexture('heltec_v3_pcb', 1024, 520, (ctx, w, h) => {
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    const mmToX = (mm: number) => ((mm + 25.1) / 50.2) * w;
    const topLabels = ['GND', '3V3', '4', '5', '17', '18', '35', '41', '42'];
    const botLabels = ['5V', 'GND', '1', '2', '3', '6', '7', '19', '20'];
    const startX = -((topLabels.length - 1) * 2.54) / 2;

    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    topLabels.forEach((lbl, i) => {
      const x = mmToX(startX + i * 2.54);
      ctx.fillStyle = lbl === '17' || lbl === '18' ? '#fbbf24' : '#f1f5f9';
      ctx.fillText(lbl, x, 72);
    });
    botLabels.forEach((lbl, i) => {
      const x = mmToX(startX + i * 2.54);
      ctx.fillStyle = lbl === '5V' ? '#f87171' : '#f1f5f9';
      ctx.fillText(lbl, x, h - 56);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('HELTEC LoRa 32 V3 · 3.3V', w - 26, h / 2 + 6);
  });
}

export function getHeltecOledTexture(line1: string): THREE.CanvasTexture {
  return makeTexture(`heltec_oled_${line1}`, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#05080d';
    ctx.fillRect(0, 0, w, h);

    // Subtle pixel scanlines
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(line1.slice(0, 16), 28, 66);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('TEMP: 4.2 C  [OK]', 28, 128);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '24px monospace';
    ctx.fillText('LoRa 915MHz · I2C 3V3', 28, 184);
    ctx.fillStyle = '#22c55e';
    ctx.fillText('● RSSI -62 dBm', 28, 226);
  });
}

export function getSht31Silkscreen(): THREE.CanvasTexture {
  return makeTexture('sht31_v1', 512, 370, (ctx, w, h) => {
    ctx.fillStyle = '#5a286e';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SHT31-D', w / 2, 74);

    ctx.font = 'bold 28px monospace';
    const labels = ['VIN', 'GND', 'SCL', 'SDA'];
    const xs = [110, 206, 306, 402];
    labels.forEach((lbl, i) => {
      ctx.fillText(lbl, xs[i], h - 38);
    });
  });
}

export function getBreadboardTexture(): THREE.CanvasTexture {
  return makeTexture('breadboard_400_v1', 1024, 688, (ctx, w, h) => {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, w, h);

    // Subtle matte plastic border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Top & bottom power rail stripes (Red + / Blue -)
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(72, 36, w - 144, 7);
    ctx.fillRect(72, h - 104, w - 144, 7);

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(72, 98, w - 144, 7);
    ctx.fillRect(72, h - 42, w - 144, 7);

    // +/- symbols
    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = '#dc2626';
    ctx.fillText('+', 36, 48);
    ctx.fillText('+', 36, h - 92);
    ctx.fillStyle = '#2563eb';
    ctx.fillText('-', 38, 108);
    ctx.fillText('-', 38, h - 32);

    // Center channel shading
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(28, h / 2 - 20, w - 56, 40);

    // Column numbers 1, 5, 10, 15, 20, 25, 30
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    for (const col of [1, 5, 10, 15, 20, 25, 30]) {
      const mmX = -((30 - 1) * 2.54) / 2 + (col - 1) * 2.54;
      const px = ((mmX + 41) / 82) * w;
      ctx.fillText(String(col), px, 134);
      ctx.fillText(String(col), px, h - 122);
    }
  });
}
