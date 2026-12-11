import React, { useEffect, useRef } from "react";
import { WeatherEffectConfig, Wall } from "../types";

export interface FoundryParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseSize: number;
  rotation: number;
  rotSpeed: number;
  pitch: number;
  pitchSpeed: number;
  alpha: number;
  maxAlpha: number;
  color: string;
  effect: string;
  phase: number;
  lifetime: number;
  age: number;
  layer: number; // 0 = background, 1 = mid, 2 = foreground
  swayAmp: number;
  swayFreq: number;
  leafType?: number; // 0 = maple, 1 = oak, 2 = birch
}

export interface SubEmitterSplash {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  speed: number;
}

export interface LightningFlash {
  intensity: number; // 0 to 1
  decay: number;
  color: string;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  if (!hex) return null;
  const clean = hex.trim();
  if (clean.startsWith("rgb")) {
    const match = clean.match(/\d+/g);
    if (match && match.length >= 3) {
      return { r: Number(match[0]), g: Number(match[1]), b: Number(match[2]) };
    }
  }
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(clean);
  if (result) {
    return {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16),
    };
  }
  const shortResult = /^#?([a-f\d])([a-f\d])([a-f\d])$/i.exec(clean);
  if (shortResult) {
    return {
      r: parseInt(shortResult[1] + shortResult[1], 16),
      g: parseInt(shortResult[2] + shortResult[2], 16),
      b: parseInt(shortResult[3] + shortResult[3], 16),
    };
  }
  return null;
}

export function colorsAreSimilar(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
  tolerance: number
) {
  const distance = Math.sqrt(
    Math.pow(r1 - r2, 2) + Math.pow(g1 - g2, 2) + Math.pow(b1 - b2, 2)
  );
  const percentDiff = (distance / 441.67) * 100;
  return percentDiff <= tolerance;
}

// ----------------- FOUNDRY VTT SPRITE DRAWING FUNCTIONS -----------------

// 1. Dendritic 6-branch Hexagonal Snowflake Sprite
export function drawFoundrySnowflake(ctx: CanvasRenderingContext2D, size: number, color: string, layer: number) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(0.8, size * 0.12);
  ctx.lineCap = "round";

  if (layer === 0) {
    // Soft distant blurry snowflake
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Crisp foreground crystalline snowflake
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, size);
    // Outer V-branches
    ctx.moveTo(0, size * 0.65);
    ctx.lineTo(size * 0.35, size * 0.85);
    ctx.moveTo(0, size * 0.65);
    ctx.lineTo(-size * 0.35, size * 0.85);
    // Inner V-branches
    ctx.moveTo(0, size * 0.35);
    ctx.lineTo(size * 0.22, size * 0.5);
    ctx.moveTo(0, size * 0.35);
    ctx.lineTo(-size * 0.22, size * 0.5);
    ctx.stroke();
  }

  // Center crystalline core
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 2. High-Velocity Rain Needle Streak
export function drawFoundryRainStreak(ctx: CanvasRenderingContext2D, size: number, color: string, vx: number, vy: number) {
  ctx.save();
  const angle = Math.atan2(vy, vx);
  ctx.rotate(angle);
  const length = Math.max(size * 2.2, Math.sqrt(vx * vx + vy * vy) * 3.8);

  const grad = ctx.createLinearGradient(0, 0, length, 0);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.6, color);
  grad.addColorStop(1, "#ffffff");

  ctx.strokeStyle = grad;
  ctx.lineWidth = Math.max(0.9, size * 0.16);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-length, 0);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.restore();
}

// 3. Botanical Autumn Maple & Oak Leaf Sprites (with 3D pitch/roll tumbling)
export function drawFoundryLeaf(ctx: CanvasRenderingContext2D, size: number, color: string, leafType: number = 0, pitch: number = 0) {
  ctx.save();
  // 3D Pitch perspective compression
  const scaleX = Math.cos(pitch);
  ctx.scale(scaleX, 1);

  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(40, 20, 10, 0.4)";
  ctx.lineWidth = 0.6;

  if (leafType === 0) {
    // Canadian Maple Leaf
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.2); // Top tip
    ctx.lineTo(size * 0.35, -size * 0.6);
    ctx.lineTo(size * 0.85, -size * 0.65);
    ctx.lineTo(size * 0.5, -size * 0.2);
    ctx.lineTo(size * 0.95, size * 0.25);
    ctx.lineTo(size * 0.4, size * 0.45);
    ctx.lineTo(size * 0.6, size * 0.9);
    ctx.lineTo(0, size * 0.7); // Stem base
    ctx.lineTo(-size * 0.6, size * 0.9);
    ctx.lineTo(-size * 0.4, size * 0.45);
    ctx.lineTo(-size * 0.95, size * 0.25);
    ctx.lineTo(-size * 0.5, -size * 0.2);
    ctx.lineTo(-size * 0.85, -size * 0.65);
    ctx.lineTo(-size * 0.35, -size * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central Stem Vein
    ctx.beginPath();
    ctx.moveTo(0, size * 0.95);
    ctx.lineTo(0, -size * 0.9);
    ctx.stroke();
  } else if (leafType === 1) {
    // Oak Leaf (lobed)
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.1);
    ctx.quadraticCurveTo(size * 0.5, -size * 0.8, size * 0.3, -size * 0.5);
    ctx.quadraticCurveTo(size * 0.75, -size * 0.2, size * 0.4, 0.1);
    ctx.quadraticCurveTo(size * 0.7, size * 0.5, size * 0.2, size * 0.8);
    ctx.lineTo(0, size * 1.1);
    ctx.lineTo(-size * 0.2, size * 0.8);
    ctx.quadraticCurveTo(-size * 0.7, size * 0.5, -size * 0.4, 0.1);
    ctx.quadraticCurveTo(-size * 0.75, -size * 0.2, -size * 0.3, -size * 0.5);
    ctx.quadraticCurveTo(-size * 0.5, -size * 0.8, 0, -size * 1.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vein
    ctx.beginPath();
    ctx.moveTo(0, size * 1.15);
    ctx.lineTo(0, -size * 0.85);
    ctx.stroke();
  } else {
    // Birch / Aspen Leaf
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.2);
    ctx.quadraticCurveTo(size * 0.85, -size * 0.2, 0, size * 0.9);
    ctx.quadraticCurveTo(-size * 0.85, -size * 0.2, 0, -size * 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, size * 1.05);
    ctx.lineTo(0, -size * 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

// 4. Delicate Cherry Blossom / Sakura Petal Sprite
export function drawFoundrySakuraPetal(ctx: CanvasRenderingContext2D, size: number, color: string, pitch: number = 0) {
  ctx.save();
  const scaleX = Math.cos(pitch);
  ctx.scale(scaleX, 1);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.bezierCurveTo(-size * 0.85, size * 0.2, -size * 0.7, -size * 0.8, -size * 0.15, -size * 1.1);
  // Notched tip characteristic of sakura petals
  ctx.lineTo(0, -size * 0.9);
  ctx.lineTo(size * 0.15, -size * 1.1);
  ctx.bezierCurveTo(size * 0.7, -size * 0.8, size * 0.85, size * 0.2, 0, size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 5. Hot Glowing Fiery Ember & Cinder Sprite
export function drawFoundryEmber(ctx: CanvasRenderingContext2D, size: number, color: string, phase: number = 0) {
  ctx.save();
  // Outer fiery glow
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.8);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.2, "#fff59d");
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, "rgba(255, 60, 0, 0)");
  ctx.fillStyle = grad;

  ctx.beginPath();
  // Organic irregular ember polygon
  const points = 5;
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const r = size * (0.8 + 0.25 * Math.sin(angle * 3 + phase));
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // White incandescence center
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 6. Bioluminescent Forest Firefly Sprite
export function drawFoundryFirefly(ctx: CanvasRenderingContext2D, size: number, color: string, phase: number = 0) {
  ctx.save();
  const pulse = 0.8 + 0.3 * Math.sin(phase);
  const glowRad = size * 2.8 * pulse;

  // Soft atmospheric halo
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRad);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.3, color);
  grad.addColorStop(0.7, color.replace("rgb", "rgba").replace(")", ", 0.25)"));
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.arc(0, 0, glowRad, 0, Math.PI * 2);
  ctx.fill();

  // Vibrant inner core
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 7. Volumetric Rolling Multi-Lobed Fog & Mist Cloud Bank
export function drawFoundryFogBlob(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  layer: number = 1,
  phase: number = 0
) {
  ctx.save();
  const rgb = hexToRgb(color) || { r: 203, g: 213, b: 225 };
  const baseColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b},`;

  if (layer === 0) {
    // Layer 0: Ground Mist Blanket - wide, low-contrast, ultra-soft expansive floor mist
    ctx.scale(1.4, 0.7);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.6);
    grad.addColorStop(0, `${baseColor} 0.38)`);
    grad.addColorStop(0.35, `${baseColor} 0.22)`);
    grad.addColorStop(0.7, `${baseColor} 0.08)`);
    grad.addColorStop(1, `${baseColor} 0)`);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.arc(0, 0, size * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (layer === 2) {
    // Layer 2: Wispy Sinuous Mist Tendril - elongated flowing ribbon
    ctx.rotate(Math.sin(phase) * 0.35);
    ctx.scale(1.8, 0.55);

    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.3);
    grad.addColorStop(0, `${baseColor} 0.45)`);
    grad.addColorStop(0.4, `${baseColor} 0.25)`);
    grad.addColorStop(0.8, `${baseColor} 0.06)`);
    grad.addColorStop(1, `${baseColor} 0)`);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.arc(0, 0, size * 1.1, 0, Math.PI * 2);
    ctx.arc(size * 0.4, -size * 0.2, size * 0.65, 0, Math.PI * 2);
    ctx.arc(-size * 0.4, size * 0.2, size * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Layer 1: Volumetric Fractal Billowing Cloud Bank (Multi-lobed Gaussian puff)
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.4);
  grad.addColorStop(0, `${baseColor} 0.48)`);
  grad.addColorStop(0.25, `${baseColor} 0.36)`);
  grad.addColorStop(0.6, `${baseColor} 0.16)`);
  grad.addColorStop(0.88, `${baseColor} 0.04)`);
  grad.addColorStop(1, `${baseColor} 0)`);
  ctx.fillStyle = grad;

  ctx.beginPath();
  // Central dense core
  ctx.arc(0, 0, size * 0.75, 0, Math.PI * 2);

  // Organic surrounding billowing lobes
  const numLobes = 6;
  for (let i = 0; i < numLobes; i++) {
    const angle = (i / numLobes) * Math.PI * 2 + Math.sin(phase + i) * 0.2;
    const dist = size * (0.42 + 0.18 * Math.sin(i * 2.3 + phase));
    const lobeRadius = size * (0.48 + 0.14 * Math.cos(i * 1.7 + phase));
    const lx = Math.cos(angle) * dist;
    const ly = Math.sin(angle) * dist;
    ctx.arc(lx, ly, lobeRadius, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

// 8. God Rays / Sunbeams Light Shaft with Atmospheric Scattering & Dust Motes
export function drawFoundrySunbeam(
  ctx: CanvasRenderingContext2D,
  width: number,
  length: number,
  color: string,
  phase: number = 0
) {
  ctx.save();
  const rgb = hexToRgb(color) || { r: 254, g: 240, b: 138 };
  const baseColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b},`;

  const grad = ctx.createLinearGradient(0, -width / 2, 0, width / 2);
  grad.addColorStop(0, `${baseColor} 0)`);
  grad.addColorStop(0.25, `${baseColor} 0.25)`);
  grad.addColorStop(0.5, `${baseColor} 0.55)`);
  grad.addColorStop(0.75, `${baseColor} 0.25)`);
  grad.addColorStop(1, `${baseColor} 0)`);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-width * 0.2, 0);
  ctx.lineTo(width * 0.2, 0);
  ctx.lineTo(width * 1.1, length);
  ctx.lineTo(-width * 1.1, length);
  ctx.closePath();
  ctx.fill();

  // Floating illuminated dust motes within the light beam
  const numMotes = 5;
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < numMotes; i++) {
    const moteY = length * ((0.15 + i * 0.18 + Math.sin(phase + i) * 0.08) % 1.0);
    const moteSpread = width * (0.2 + (moteY / length) * 0.7);
    const moteX = Math.sin(phase * 1.2 + i * 2.1) * moteSpread * 0.6;
    const moteAlpha = 0.4 + 0.4 * Math.sin(phase * 2.0 + i * 1.5);
    const moteSize = 1.2 + 0.8 * Math.sin(i);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, moteAlpha));
    ctx.beginPath();
    ctx.arc(moteX, moteY, moteSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// 9. Underwater Caustics & Bubbles
export function drawFoundryBubble(ctx: CanvasRenderingContext2D, size: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Highlight
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-size * 0.35, -size * 0.35, size * 0.25, size * 0.12, Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ----------------- WEATHER COMPONENT -----------------

export interface WeatherEffectProps {
  effect?: string | undefined;
  effects?: WeatherEffectConfig[];
  width?: number;
  height?: number;
  style?: React.CSSProperties;
  walls?: Wall[];
  mapImageUrl?: string;
  mapWallColor?: string;
  mapWallColors?: Array<{ color: string; tolerance?: number }>;
  mapWallTolerance?: number;
}

export default function WeatherEffect({
  effect,
  effects,
  width,
  height,
  style,
  walls = [],
  mapImageUrl,
  mapWallColor,
  mapWallColors = [],
  mapWallTolerance = 25,
}: WeatherEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenBufferRef = useRef<{ data: Uint8ClampedArray; w: number; h: number } | null>(null);
  const particlesRef = useRef<FoundryParticle[]>([]);
  const splashesRef = useRef<SubEmitterSplash[]>([]);
  const lightningRef = useRef<LightningFlash>({ intensity: 0, decay: 0.92, color: "#ffffff" });
  const lastLightningTimeRef = useRef<number>(0);
  const lastConfigRef = useRef<string>("");
  const lastTimeRef = useRef<number>(performance.now());

  // Load map image buffer for collision & interior occlusion
  useEffect(() => {
    if (!mapImageUrl) {
      offscreenBufferRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const maxDim = 400;
        let w = img.naturalWidth || img.width || 400;
        let h = img.naturalHeight || img.height || 300;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const imgData = ctx.getImageData(0, 0, w, h);
          offscreenBufferRef.current = {
            data: imgData.data,
            w,
            h,
          };
        }
      } catch (_) {
        offscreenBufferRef.current = null;
      }
    };
    img.src = mapImageUrl;
  }, [mapImageUrl]);

  const isColorBlocked = (x: number, y: number, avoidColorHex?: string, avoidTolerance: number = 25) => {
    const buffer = offscreenBufferRef.current;
    if (!buffer) return false;

    const w = width || window.innerWidth;
    const h = height || window.innerHeight;

    const offX = Math.floor((x / w) * buffer.w);
    const offY = Math.floor((y / h) * buffer.h);

    if (offX < 0 || offX >= buffer.w || offY < 0 || offY >= buffer.h) return false;

    const idx = (offY * buffer.w + offX) * 4;
    const r = buffer.data[idx];
    const g = buffer.data[idx + 1];
    const b = buffer.data[idx + 2];
    const a = buffer.data[idx + 3];
    if (a === 0) return false;

    if (mapWallColor) {
      const targetRgb = hexToRgb(mapWallColor);
      if (targetRgb && colorsAreSimilar(r, g, b, targetRgb.r, targetRgb.g, targetRgb.b, mapWallTolerance)) {
        return true;
      }
    }

    if (mapWallColors && mapWallColors.length > 0) {
      for (const wc of mapWallColors) {
        if (wc.color) {
          const targetRgb = hexToRgb(wc.color);
          if (targetRgb && colorsAreSimilar(r, g, b, targetRgb.r, targetRgb.g, targetRgb.b, wc.tolerance ?? 25)) {
            return true;
          }
        }
      }
    }

    if (avoidColorHex) {
      const targetRgb = hexToRgb(avoidColorHex);
      if (targetRgb && colorsAreSimilar(r, g, b, targetRgb.r, targetRgb.g, targetRgb.b, avoidTolerance)) {
        return true;
      }
    }

    return false;
  };

  // Helper to spawn a Foundry VTT particle
  const spawnParticle = (
    effType: string,
    densityScale: number,
    speedScale: number,
    sizeScale: number,
    directionDeg: number,
    opacityVal: number,
    tintColor?: string,
    currentW: number = 1000,
    currentH: number = 700,
    randomY: boolean = true
  ): FoundryParticle => {
    let px = Math.random() * currentW;
    let py = randomY ? Math.random() * currentH : -10;
    const rad = ((directionDeg ?? 105) * Math.PI) / 180;
    const baseSpeed = 1.0 * (speedScale || 1.0);

    let vx = Math.cos(rad) * baseSpeed * 3;
    let vy = Math.sin(rad) * baseSpeed * 3;
    let size = 10 * (sizeScale || 1.0);
    let color = tintColor || "#ffffff";
    let rotSpeed = (Math.random() - 0.5) * 0.05;
    let pitchSpeed = 0.02 + Math.random() * 0.04;
    let swayAmp = 20 + Math.random() * 30;
    let swayFreq = 1.0 + Math.random() * 1.5;
    let maxAlpha = opacityVal ?? 0.9;
    let layer = Math.floor(Math.random() * 3); // 0, 1, 2
    let leafType = Math.floor(Math.random() * 3);

    switch (effType) {
      case "rain":
        size = 8 * (sizeScale || 1.0);
        vx = Math.cos(rad) * (18 + Math.random() * 6) * speedScale;
        vy = Math.sin(rad) * (18 + Math.random() * 6) * speedScale;
        color = tintColor || "#d0e8ee";
        maxAlpha = (0.7 + Math.random() * 0.3) * (opacityVal || 0.85);
        break;

      case "storm":
        size = 10 * (sizeScale || 1.0);
        vx = Math.cos(rad) * (24 + Math.random() * 8) * speedScale;
        vy = Math.sin(rad) * (24 + Math.random() * 8) * speedScale;
        color = tintColor || "#b8d5e5";
        maxAlpha = (0.8 + Math.random() * 0.2) * (opacityVal || 0.9);
        break;

      case "snow":
        size = (4 + Math.random() * 8) * (sizeScale || 1.0);
        vx = Math.cos(rad) * (1.2 + Math.random() * 1.5) * speedScale;
        vy = Math.sin(rad) * (1.5 + Math.random() * 2.0) * speedScale;
        color = tintColor || "#ffffff";
        swayAmp = 15 + Math.random() * 25;
        swayFreq = 0.8 + Math.random() * 1.2;
        rotSpeed = (Math.random() - 0.5) * 0.03;
        maxAlpha = (0.6 + Math.random() * 0.4) * (opacityVal || 0.9);
        break;

      case "blizzard":
        size = (5 + Math.random() * 9) * (sizeScale || 1.0);
        vx = -Math.abs(Math.cos(rad) * (14 + Math.random() * 8) * speedScale);
        vy = (1.5 + Math.random() * 3.0) * speedScale;
        color = tintColor || "#e0f2fe";
        swayAmp = 8 + Math.random() * 12;
        swayFreq = 3.0;
        maxAlpha = (0.7 + Math.random() * 0.3) * (opacityVal || 0.85);
        break;

      case "autumn_leaves":
      case "leaves_orange":
      case "leaves_green":
        size = (12 + Math.random() * 8) * (sizeScale || 1.0);
        vx = Math.cos(rad) * (2.2 + Math.random() * 1.8) * speedScale;
        vy = Math.sin(rad) * (2.0 + Math.random() * 1.5) * speedScale;
        const leafHues = ["#d94823", "#e58e26", "#f1c40f", "#b71540", "#78281f"];
        color = tintColor || leafHues[Math.floor(Math.random() * leafHues.length)];
        swayAmp = 25 + Math.random() * 35;
        swayFreq = 1.2 + Math.random() * 0.8;
        rotSpeed = (Math.random() - 0.5) * 0.06;
        pitchSpeed = 0.03 + Math.random() * 0.05;
        maxAlpha = (0.8 + Math.random() * 0.2) * (opacityVal || 0.95);
        break;

      case "cherry_blossoms":
      case "petals_pink":
        size = (10 + Math.random() * 6) * (sizeScale || 1.0);
        vx = Math.cos(rad) * (2.0 + Math.random() * 1.5) * speedScale;
        vy = Math.sin(rad) * (1.8 + Math.random() * 1.2) * speedScale;
        const sakuraHues = ["#f689a7", "#ffb7c5", "#ffc0cb", "#e056fd"];
        color = tintColor || sakuraHues[Math.floor(Math.random() * sakuraHues.length)];
        swayAmp = 20 + Math.random() * 30;
        swayFreq = 1.5;
        rotSpeed = (Math.random() - 0.5) * 0.05;
        pitchSpeed = 0.04 + Math.random() * 0.04;
        maxAlpha = (0.75 + Math.random() * 0.25) * (opacityVal || 0.9);
        break;

      case "embers":
        size = (3 + Math.random() * 6) * (sizeScale || 1.0);
        if (!randomY) py = currentH + 10;
        vx = (Math.random() - 0.5) * 1.5 * speedScale;
        vy = -(2.5 + Math.random() * 3.5) * speedScale; // Rising up
        color = tintColor || "#ff5722";
        swayAmp = 8 + Math.random() * 14;
        swayFreq = 2.5 + Math.random() * 2.0;
        maxAlpha = (0.8 + Math.random() * 0.2) * (opacityVal || 0.95);
        break;

      case "fireflies":
        size = (4 + Math.random() * 5) * (sizeScale || 1.0);
        vx = (Math.random() - 0.5) * 0.8 * speedScale;
        vy = (Math.random() - 0.5) * 0.8 * speedScale;
        color = tintColor || "#bef264";
        swayAmp = 15;
        swayFreq = 0.6;
        maxAlpha = (0.7 + Math.random() * 0.3) * (opacityVal || 0.95);
        break;

      case "fog":
        // 3-layer volumetric mist distribution
        layer = Math.floor(Math.random() * 3);
        if (layer === 0) {
          // Layer 0: Ground Mist Blanket
          size = (180 + Math.random() * 160) * (sizeScale || 1.0);
          vx = Math.cos(rad) * (0.35 + Math.random() * 0.3) * speedScale;
          vy = Math.sin(rad) * (0.12 + Math.random() * 0.15) * speedScale;
          maxAlpha = (0.28 + Math.random() * 0.22) * (opacityVal || 0.65);
        } else if (layer === 2) {
          // Layer 2: Wispy Sinuous Tendril
          size = (100 + Math.random() * 110) * (sizeScale || 1.0);
          vx = Math.cos(rad) * (0.75 + Math.random() * 0.45) * speedScale;
          vy = Math.sin(rad) * (0.25 + Math.random() * 0.3) * speedScale;
          maxAlpha = (0.35 + Math.random() * 0.25) * (opacityVal || 0.65);
        } else {
          // Layer 1: Mid-Altitude Rolling Cloud Bank
          size = (140 + Math.random() * 130) * (sizeScale || 1.0);
          vx = Math.cos(rad) * (0.55 + Math.random() * 0.4) * speedScale;
          vy = Math.sin(rad) * (0.18 + Math.random() * 0.22) * speedScale;
          maxAlpha = (0.32 + Math.random() * 0.25) * (opacityVal || 0.65);
        }
        color = tintColor || "#cbd5e1";
        rotSpeed = (Math.random() - 0.5) * 0.008;
        swayAmp = 12 + Math.random() * 18;
        swayFreq = 0.5 + Math.random() * 0.5;
        break;

      case "sandstorm":
      case "sand":
        size = (4 + Math.random() * 8) * (sizeScale || 1.0);
        vx = -Math.abs(Math.cos(rad) * (16 + Math.random() * 10) * speedScale);
        vy = (Math.random() - 0.4) * 4 * speedScale;
        const sandHues = ["#d4a373", "#e9c46a", "#f4a261", "#e76f51", "#ccd5ae"];
        color = tintColor || sandHues[Math.floor(Math.random() * sandHues.length)];
        maxAlpha = (0.65 + Math.random() * 0.35) * (opacityVal || 0.8);
        break;

      case "sunbeams":
        size = (140 + Math.random() * 100) * (sizeScale || 1.0);
        vx = 0.1 * speedScale;
        vy = 0.1 * speedScale;
        color = tintColor || "#fef08a";
        maxAlpha = 0.5 * (opacityVal || 0.55);
        break;

      case "caustics":
        size = (6 + Math.random() * 12) * (sizeScale || 1.0);
        if (!randomY) py = currentH + 10;
        vx = (Math.random() - 0.5) * 0.8 * speedScale;
        vy = -(1.2 + Math.random() * 1.8) * speedScale; // Rising bubbles
        color = tintColor || "#38bdf8";
        swayAmp = 10;
        swayFreq = 1.8;
        maxAlpha = 0.75 * (opacityVal || 0.75);
        break;

      case "clouds":
        size = (240 + Math.random() * 200) * (sizeScale || 1.0);
        vx = Math.cos(rad) * 0.75 * speedScale;
        vy = Math.sin(rad) * 0.35 * speedScale;
        color = tintColor || "rgba(15, 23, 42, 0.45)";
        maxAlpha = 0.4 * (opacityVal || 0.45);
        rotSpeed = (Math.random() - 0.5) * 0.005;
        swayAmp = 15;
        swayFreq = 0.4;
        break;

      default:
        break;
    }

    return {
      x: px,
      y: py,
      vx,
      vy,
      size,
      baseSize: size,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed,
      pitch: Math.random() * Math.PI * 2,
      pitchSpeed,
      alpha: maxAlpha,
      maxAlpha,
      color,
      effect: effType,
      phase: Math.random() * Math.PI * 2,
      lifetime: 4 + Math.random() * 6,
      age: Math.random() * 4,
      layer,
      swayAmp,
      swayFreq,
      leafType,
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Normalizing active configs
    const activeConfigs: WeatherEffectConfig[] = [];
    if (effects && effects.length > 0) {
      activeConfigs.push(...effects);
    } else if (effect && effect !== "none") {
      activeConfigs.push({
        id: "legacy",
        effect: effect,
        quantity: 100,
        scale: 1,
        speed: 1,
      });
    }

    const currentConfigStr = JSON.stringify({ effect, effects, mapImageUrl });

    if (activeConfigs.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particlesRef.current = [];
      splashesRef.current = [];
      lastConfigRef.current = currentConfigStr;
      return;
    }

    let animationFrameId: number;

    const handleResize = () => {
      canvas.width = width || window.innerWidth;
      canvas.height = height || window.innerHeight;
    };
    handleResize();

    const currentW = width || canvas.width;
    const currentH = height || canvas.height;

    // Initialize particles
    if (currentConfigStr !== lastConfigRef.current || particlesRef.current.length === 0) {
      const particles: FoundryParticle[] = [];
      splashesRef.current = [];

      for (const conf of activeConfigs) {
        const eff = conf.effect || "rain";
        const count = Math.min(
          350,
          Math.max(10, Math.round(((conf.quantity ?? 100) / 100) * (eff === "fog" || eff === "clouds" || eff === "sunbeams" ? 18 : 90)))
        );

        for (let i = 0; i < count; i++) {
          particles.push(
            spawnParticle(
              eff,
              (conf.quantity ?? 100) / 100,
              conf.speed ?? 1.0,
              conf.scale ?? 1.0,
              (conf as any).direction ?? (conf.custom_vx !== undefined ? Math.atan2(conf.custom_vy || 1, conf.custom_vx || 1) * (180 / Math.PI) : 105),
              (conf as any).opacity ?? 0.9,
              conf.custom_color || (conf as any).tint,
              currentW,
              currentH,
              true
            )
          );
        }
      }

      particlesRef.current = particles;
      lastConfigRef.current = currentConfigStr;
      lastTimeRef.current = performance.now();
    }

    let t = 0;

    const animate = (timestamp: number) => {
      const now = timestamp || performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;
      t += dt;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const latestW = width || canvas.width;
      const latestH = height || canvas.height;
      const particles = particlesRef.current;
      const splashes = splashesRef.current;

      // 1. Process Lightning for Storms
      const hasStorm = activeConfigs.some((c) => c.effect === "storm" || (c as any).lightning);
      if (hasStorm) {
        if (now - lastLightningTimeRef.current > 4000 + Math.random() * 8000) {
          lastLightningTimeRef.current = now;
          lightningRef.current.intensity = 0.85 + Math.random() * 0.15;
          lightningRef.current.decay = 0.88;
        }
      }

      if (lightningRef.current.intensity > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(235, 245, 255, ${lightningRef.current.intensity * 0.45})`;
        ctx.fillRect(0, 0, latestW, latestH);
        ctx.restore();
        lightningRef.current.intensity *= Math.pow(lightningRef.current.decay, dt * 60);
      }

      // 2. Render Sub-Emitter Splashes (Rain impact ripples)
      if (splashes.length > 0) {
        ctx.save();
        for (let sIdx = splashes.length - 1; sIdx >= 0; sIdx--) {
          const sp = splashes[sIdx];
          sp.radius += sp.speed * dt * 60;
          sp.alpha -= 0.025 * dt * 60;
          if (sp.alpha <= 0 || sp.radius >= sp.maxRadius) {
            splashes.splice(sIdx, 1);
            continue;
          }
          ctx.strokeStyle = sp.color.replace("rgb", "rgba").replace(")", `, ${sp.alpha * 0.7})`);
          ctx.lineWidth = Math.max(0.8, (1.0 - sp.radius / sp.maxRadius) * 2.0);
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, sp.radius, sp.radius * 0.4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Render and Update Foundry Weather Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.age += dt;
        p.rotation += p.rotSpeed * dt * 60;
        p.pitch += p.pitchSpeed * dt * 60;

        // Dynamic motion & sway
        let moveX = p.vx * dt * 60;
        let moveY = p.vy * dt * 60;

        if (p.effect === "snow" || p.effect === "autumn_leaves" || p.effect === "cherry_blossoms") {
          moveX += Math.sin(t * p.swayFreq + p.phase) * (p.swayAmp * 0.04);
        } else if (p.effect === "embers") {
          // Brownian micro-turbulence
          moveX += (Math.sin(t * p.swayFreq + p.phase) + (Math.random() - 0.5) * 0.6) * 1.2;
        } else if (p.effect === "fireflies") {
          moveX += Math.cos(t * p.swayFreq + p.phase) * 0.8;
          moveY += Math.sin(t * p.swayFreq * 0.8 + p.phase) * 0.8;
        } else if (p.effect === "fog" || p.effect === "clouds") {
          // Aerodynamic atmospheric curl-drift and rolling convection
          moveX += Math.sin(t * (p.swayFreq || 0.4) + p.phase + p.y * 0.002) * (p.swayAmp || 12) * 0.05;
          moveY += Math.cos(t * (p.swayFreq || 0.4) * 0.8 + p.phase + p.x * 0.002) * (p.swayAmp || 12) * 0.03;
        }

        p.x += moveX;
        p.y += moveY;

        // Check occlusion / wall collision for rain/snow/leaves
        if (p.effect === "rain" || p.effect === "storm") {
          if (isColorBlocked(p.x, p.y, undefined, 25)) {
            // Spawn impact splash
            if (splashes.length < 60) {
              splashes.push({
                x: p.x,
                y: p.y,
                radius: 2,
                maxRadius: 8 + Math.random() * 8,
                alpha: 0.85,
                color: p.color || "#d0e8ee",
                speed: 0.8 + Math.random() * 0.4,
              });
            }
            // Recycle particle
            p.x = Math.random() * latestW;
            p.y = -10;
            continue;
          }
        }

        // Boundary checks and respawning
        const isOutOfBounds =
          p.x < -200 ||
          p.x > latestW + 200 ||
          p.y < -200 ||
          p.y > latestH + 200 ||
          p.age >= p.lifetime;

        if (isOutOfBounds) {
          if (p.effect === "rain" || p.effect === "storm") {
            // Splash on ground bottom
            if (p.y >= latestH && splashes.length < 60) {
              splashes.push({
                x: p.x,
                y: latestH - 2,
                radius: 2,
                maxRadius: 10 + Math.random() * 6,
                alpha: 0.8,
                color: p.color || "#d0e8ee",
                speed: 0.8,
              });
            }
          }

          // Respawn at top or edge based on direction
          p.age = 0;
          if (p.effect === "embers" || p.effect === "caustics") {
            p.x = Math.random() * latestW;
            p.y = latestH + 10;
          } else if (p.vx < -5) {
            // Blizzard / Sandstorm from right to left
            p.x = latestW + 10;
            p.y = Math.random() * latestH;
          } else {
            p.x = Math.random() * latestW;
            p.y = -10;
          }
          continue;
        }

        // Render Particle Sprite
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        let renderAlpha = p.alpha;
        if (p.effect === "fireflies") {
          renderAlpha = p.maxAlpha * (0.25 + 0.75 * Math.pow(Math.sin(t * 1.8 + p.phase), 2));
        } else if (p.effect === "embers") {
          // Fade as it rises
          renderAlpha = p.maxAlpha * Math.max(0.1, 1.0 - (latestH - p.y) / (latestH * 1.1));
        } else if (p.effect === "sunbeams") {
          renderAlpha = p.maxAlpha * (0.65 + 0.35 * Math.sin(t * 0.8 + p.phase));
        } else if (p.effect === "fog") {
          const lifeRatio = p.lifetime > 0 ? p.age / p.lifetime : 0.5;
          const edgeFade = Math.sin(Math.min(1, Math.max(0, lifeRatio)) * Math.PI);
          renderAlpha = p.maxAlpha * (0.8 + 0.2 * Math.sin(t * 0.5 + p.phase)) * Math.max(0.3, edgeFade);
        }

        ctx.globalAlpha = Math.max(0, Math.min(1, renderAlpha));

        // Use additive blend mode for glowing elements
        if (p.effect === "embers" || p.effect === "fireflies" || p.effect === "sunbeams") {
          ctx.globalCompositeOperation = "screen";
        }

        const dynamicFogSize = (p.baseSize || p.size) * (0.92 + 0.16 * Math.sin(t * 0.5 + p.phase));

        switch (p.effect) {
          case "rain":
          case "storm":
            drawFoundryRainStreak(ctx, p.size, p.color, p.vx, p.vy);
            break;

          case "snow":
          case "blizzard":
            drawFoundrySnowflake(ctx, p.size, p.color, p.layer);
            break;

          case "autumn_leaves":
          case "leaves_orange":
          case "leaves_green":
            drawFoundryLeaf(ctx, p.size, p.color, p.leafType || 0, p.pitch);
            break;

          case "cherry_blossoms":
          case "petals_pink":
            drawFoundrySakuraPetal(ctx, p.size, p.color, p.pitch);
            break;

          case "embers":
            drawFoundryEmber(ctx, p.size, p.color, p.phase);
            break;

          case "fireflies":
            drawFoundryFirefly(ctx, p.size, p.color, p.phase);
            break;

          case "fog":
            drawFoundryFogBlob(ctx, dynamicFogSize, p.color, p.layer, p.phase + t * 0.3);
            break;

          case "sunbeams":
            drawFoundrySunbeam(ctx, p.size, latestH * 1.4, p.color, p.phase + t * 0.8);
            break;

          case "caustics":
            drawFoundryBubble(ctx, p.size, p.color);
            break;

          case "clouds":
            drawFoundryFogBlob(ctx, dynamicFogSize, p.color, p.layer ?? 1, p.phase + t * 0.2);
            break;

          case "sandstorm":
          case "sand":
          default:
            // Sand / particulate streak
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.6, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
        }

        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [effects, effect, width, height, mapImageUrl, mapWallColor, mapWallColors, mapWallTolerance]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none"
      style={{
        width: "100%",
        height: "100%",
        ...style,
      }}
    />
  );
}
