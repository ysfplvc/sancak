import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const VERSION = '1.71.0';
// 1.63.0: geliştirici kilidi. Harita ve avlu düzenleyicileri ile test modu yalnız geliştiricinin tarayıcısında açılır.
// Gizli bağlantıyla (?gelistirici=...) bir kez açılır (25); kodda anahtarın kendisi yok, yalnız SHA-256 özeti var.
const DEV_HASH = '2b4587c5f232e9c3be3f4f4c3f1646b17037aec2f8cbb04b737731d64b2840d3';
const DEV = (() => { try { return localStorage.getItem('sancak_dev') === DEV_HASH; } catch (e) { return false; } })();
const DESKTOP = matchMedia('(pointer: fine)').matches && matchMedia('(hover: hover)').matches && Math.max(screen.width || 0, innerWidth) >= 900; // düzenleyiciler yalnız masaüstünde
const DAY_SEC = 15; // 1.58.0: bir sefer günü 15 gerçek saniye (eskiden 6)
for (const el of document.querySelectorAll('.vtext')) el.textContent = 'Sancak v' + VERSION;

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const turnTo = (a, b, max) => a + clamp(angDiff(b, a), -max, max);
const r2 = v => Math.round(v * 100) / 100;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

let toastTimer = null, walkUI = false, arenaUI = false;
function showToast(msg, ms = 3200) {
  const el = $('toast');
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = '0'; }, ms);
}

function copyTextFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) { }
  ta.remove();
}

