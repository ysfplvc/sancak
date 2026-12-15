// ---------- 1.36.12: BLENDER MODELLERİ (GLB) ----------
// Modeller assets/ klasöründen yüklenir. Yüklenemezse (ağ yok, dosya yok) oyun kodla çizilen eski yapılarla çalışmaya devam eder.
// Üst düzey await: oyun, modeller hazır olunca (en çok 8 sn) başlar; sahne kurucular modeli eşzamanlı kullanabilsin diye.
const MODELS = {};
async function loadModel(key, url, ms = 8000) {
  try {
    const gltf = await Promise.race([new GLTFLoader().loadAsync(url), new Promise((_, no) => setTimeout(() => no(new Error('zaman aşımı')), ms))]);
    gltf.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    MODELS[key] = gltf.scene;
  } catch (e) { console.warn('model yüklenemedi:', key, e); }
}
await loadModel('tasev', 'assets/tasev.glb');
// modelden kopya: geometri ve malzeme paylaşılır (ek GPU belleği yok)
function modelClone(key, x, y, z, ry = 0, s = 1) {
  const m = MODELS[key]; if (!m) return null;
  const c = m.clone(true); c.position.set(x, y, z); c.rotation.y = ry; c.scale.setScalar(s); return c;
}
