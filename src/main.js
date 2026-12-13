import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
const ghostLoader = new GLTFLoader();
console.log("main.js 読み込み開始");
let ghostModel = null;
let ghostAnimations = [];
ghostLoader.load(
`${import.meta.env.BASE_URL}models/blind-stalker.glb`,
  (gltf) => {
    ghostModel = gltf.scene;
    ghostAnimations = gltf.animations;

    console.log("Blind Stalker 読み込み成功！");
    console.log("アニメーション数:", ghostAnimations.length);
    console.log("アニメーション名:", ghostAnimations.map(a => a.name));
    console.log("モデル:", ghostModel);
  },
  (progress) => {
    console.log(
      "鬼モデル読み込み中:",
      Math.round(progress.loaded / progress.total * 100) + "%"
    );
  },
  (error) => {
    console.error("鬼モデルの読み込み失敗:", error);
  }
);
// シーンを作成
const scene = new THREE.Scene();
const walls = [];
scene.background = new THREE.Color(0x111827);

// カメラを作成
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(0, 2, 8);

// レンダラーを作成
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 光を追加
const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(5, 10, 5);
scene.add(light);

scene.add(new THREE.AmbientLight(0xffffff, 0.85));

// カーペットの質感を作成
const carpetCanvas = document.createElement("canvas");
carpetCanvas.width = 512;
carpetCanvas.height = 512;

const carpetContext = carpetCanvas.getContext("2d");

// カーペットの基本色
carpetContext.fillStyle = "#b9a66b";
carpetContext.fillRect(0, 0, 512, 512);

// 細かな繊維と色むら
for (let i = 0; i < 18000; i++) {
  const x = Math.random() * 512;
  const y = Math.random() * 512;

  const brightness = Math.random() > 0.5 ? 20 : -20;

  carpetContext.strokeStyle =
    `rgba(${brightness > 0 ? 230 : 80}, ${brightness > 0 ? 210 : 70}, ${brightness > 0 ? 150 : 40}, 0.25)`;

  carpetContext.beginPath();
  carpetContext.moveTo(x, y);
  carpetContext.lineTo(x + Math.random() * 3, y + Math.random() * 3);
  carpetContext.stroke();
}

const carpetTexture = new THREE.CanvasTexture(carpetCanvas);
carpetTexture.wrapS = THREE.RepeatWrapping;
carpetTexture.wrapT = THREE.RepeatWrapping;
carpetTexture.repeat.set(80, 80);
carpetTexture.colorSpace = THREE.SRGBColorSpace;

// 床を作成
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  new THREE.MeshStandardMaterial({
    map: carpetTexture,
    roughness: 1
  })
);

floor.rotation.x = -Math.PI / 2;
scene.add(floor);
// 天井パネルのテクスチャを作成
const ceilingCanvas = document.createElement("canvas");
ceilingCanvas.width = 256;
ceilingCanvas.height = 256;

const ceilingContext = ceilingCanvas.getContext("2d");

// 天井板の基本色
ceilingContext.fillStyle = "#d8d5c5";
ceilingContext.fillRect(0, 0, 256, 256);

// 天井板の細かな色むら
for (let i = 0; i < 1500; i++) {
  const x = Math.random() * 256;
  const y = Math.random() * 256;

  ceilingContext.fillStyle =
    Math.random() > 0.5
      ? "rgba(255,255,255,0.08)"
      : "rgba(80,75,60,0.05)";

  ceilingContext.fillRect(x, y, 2, 2);
}

// 天井板の継ぎ目
ceilingContext.strokeStyle = "#aaa795";
ceilingContext.lineWidth = 3;
ceilingContext.strokeRect(1, 1, 254, 254);

// テクスチャ化
const ceilingTexture = new THREE.CanvasTexture(ceilingCanvas);
ceilingTexture.wrapS = THREE.RepeatWrapping;
ceilingTexture.wrapT = THREE.RepeatWrapping;
ceilingTexture.repeat.set(100, 100);

// 天井を作成
const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  new THREE.MeshStandardMaterial({
    map: ceilingTexture,
    roughness: 1,
    side: THREE.DoubleSide
  })
);

ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 4;
scene.add(ceiling);
// 壁を作成する関数
// バックルーム風の壁紙テクスチャ
const wallpaperCanvas = document.createElement("canvas");
wallpaperCanvas.width = 256;
wallpaperCanvas.height = 256;

const wallpaperContext = wallpaperCanvas.getContext("2d");

// 黄色い壁紙の基本色
wallpaperContext.fillStyle = "#c8b875";
wallpaperContext.fillRect(0, 0, 256, 256);

// 細かな壁紙の模様
for (let i = 0; i < 5000; i++) {
  const x = Math.random() * 256;
  const y = Math.random() * 256;

  wallpaperContext.fillStyle =
    Math.random() > 0.5
      ? "rgba(255,245,180,0.12)"
      : "rgba(90,70,30,0.10)";

  wallpaperContext.fillRect(x, y, 1, 2);
}

const wallpaperTexture = new THREE.CanvasTexture(wallpaperCanvas);
wallpaperTexture.colorSpace = THREE.SRGBColorSpace;
wallpaperTexture.wrapS = THREE.RepeatWrapping;
wallpaperTexture.wrapT = THREE.RepeatWrapping;
wallpaperTexture.repeat.set(1, 1);
function createWall(x, z) {
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(5, 4, 5),
    new THREE.MeshStandardMaterial({
  map: wallpaperTexture,
  roughness: 1
})
  );

  wall.position.set(x, 2, z);
  scene.add(wall);
  walls.push(wall);
}

// 迷路の基本設定
const mazeSize = 50;
const maze = [];

for (let z = 0; z < mazeSize; z++) {
  maze[z] = [];

  for (let x = 0; x < mazeSize; x++) {
    maze[z][x] = 1;
  }
}
// 迷路を掘る処理
function digMaze(x, z) {
  maze[z][x] = 0;

  const directions = [
    [0, -2],
    [0, 2],
    [-2, 0],
    [2, 0]
  ];

  directions.sort(() => Math.random() - 0.5);

  for (const [dx, dz] of directions) {
    const nx = x + dx;
    const nz = z + dz;

    if (
      nx > 0 && nx < mazeSize - 1 &&
      nz > 0 && nz < mazeSize - 1 &&
      maze[nz][nx] === 1
    ) {
      maze[z + dz / 2][x + dx / 2] = 0;
      digMaze(nx, nz);
    }
  }
}
// 迷路の生成開始（中央から）
const center = Math.floor(mazeSize / 2);
digMaze(center, center);
// マップ中央に3×3マスのスタート広場を作る
for (let z = center - 1; z <= center + 1; z++) {
  for (let x = center - 1; x <= center + 1; x++) {
    maze[z][x] = 0;
  }
}
// ゴール地点をランダムに決定
let goalX;
let goalZ;

do {
  goalX = Math.floor(Math.random() * mazeSize);
  goalZ = Math.floor(Math.random() * mazeSize);
} while (
  maze[goalZ][goalX] !== 0 ||
  (Math.abs(goalX - center) <= 1 &&
   Math.abs(goalZ - center) <= 1)
);

// 迷路を3Dの壁として配置
const cellSize = 5;
const startX = -((mazeSize - 1) * cellSize) / 2;
const startZ = -((mazeSize - 1) * cellSize) / 2;
// ゴールの3D座標
const goalPosition = new THREE.Vector3(
  startX + goalX * cellSize,
  0,
  startZ + goalZ * cellSize
);
// 鬼時間風の脱出口
const goalGate = new THREE.Group();

//脱出口のデザイン

// 暗赤色の門の素材
const gateMaterial = new THREE.MeshStandardMaterial({
  color: 0x350000,
  emissive: 0x990000,
  emissiveIntensity: 1.8,
  roughness: 0.7
});

// 左右の太い柱
const pillarGeometry = new THREE.BoxGeometry(0.3, 2.8, 0.35);

for (const x of [-1, 1]) {
  const pillar = new THREE.Mesh(pillarGeometry, gateMaterial);
  pillar.position.set(x, 1.4, 0);
  goalGate.add(pillar);
}

// 上部の太い装飾
const topBar = new THREE.Mesh(
  new THREE.BoxGeometry(2.5, 0.35, 0.4),
  gateMaterial
);
topBar.position.set(0, 2.85, 0);
goalGate.add(topBar);

// 門の中央の異空間
const portal = new THREE.Mesh(
  new THREE.PlaneGeometry(1.7, 2.5),
  new THREE.MeshBasicMaterial({
    color: 0x390000,
    side: THREE.DoubleSide
  })
);
portal.position.set(0, 1.4, 0.05);
goalGate.add(portal);

// 赤い渦の輪
for (let i = 0; i < 3; i++) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(
      0.45 + i * 0.2,
      0.035,
      10,
      48
    ),
    new THREE.MeshBasicMaterial({
      color: i === 1 ? 0xff2200 : 0xaa0000
    })
  );

  ring.position.set(0, 1.4, 0.1 + i * 0.01);
  goalGate.add(ring);
}

// 上部の赤い装飾
for (const x of [-0.65, 0.65]) {
  const ornament = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.55, 4),
    gateMaterial
  );

  ornament.position.set(x, 3.2, 0);
  goalGate.add(ornament);
}

// 赤い光
const gateLight = new THREE.PointLight(0xff0000, 4, 10);
gateLight.position.set(0, 1.5, 1);
goalGate.add(gateLight);
// ゴール周囲の壁を探す方向
const wallDirections = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0]
];
const wallDirection = wallDirections.find(([dx, dz]) => {
  const x = goalX + dx;
  const z = goalZ + dz;

  return (
    x >= 0 && x < mazeSize &&
    z >= 0 && z < mazeSize &&
    maze[z][x] === 1
  );
});

// 壁に張り付くように配置
if (wallDirection) {
  const [dx, dz] = wallDirection;

  goalGate.position.set(
    goalPosition.x + dx * cellSize * 0.5 - dx * 0.2,
    0,
    goalPosition.z + dz * cellSize * 0.5 - dz * 0.2
  );

  goalGate.rotation.y = Math.atan2(-dx, -dz);
} else {
  goalGate.position.copy(goalPosition);
}

scene.add(goalGate);
// コンパスアイテムを配置
const compassItems = [];
const compassGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.15, 16);
const compassMaterial = new THREE.MeshBasicMaterial({
  color: 0xffd700
});

for (let i = 0; i < 25; i++) {
  let x, z;

  do {
    x = Math.floor(Math.random() * mazeSize);
    z = Math.floor(Math.random() * mazeSize);
  } while (
    maze[z][x] !== 0 ||
    (Math.abs(x - center) <= 1 && Math.abs(z - center) <= 1)
  );

  const compass = new THREE.Mesh(
    compassGeometry,
    compassMaterial
  );

  compass.position.set(
    startX + x * cellSize,
    0.35,
    startZ + z * cellSize
  );

  scene.add(compass);
  compassItems.push(compass);
}
// ゴール方向を示す矢印
const goalArrow = document.createElement("div");
goalArrow.textContent = "↑";
goalArrow.style.position = "fixed";
goalArrow.style.top = "15%";
goalArrow.style.left = "50%";
goalArrow.style.transform = "translateX(-50%)";
goalArrow.style.fontSize = "60px";
goalArrow.style.color = "#ffff00";
goalArrow.style.textShadow = "0 0 10px black";
goalArrow.style.display = "none";
goalArrow.style.zIndex = "1000";
goalArrow.style.pointerEvents = "none";
document.body.appendChild(goalArrow);
// コンパス取得判定
let compassFound = false;
let compassArrowTimer = null;

function checkCompassItems() {
  for (let i = compassItems.length - 1; i >= 0; i--) {
    const compass = compassItems[i];
    const distance = camera.position.distanceTo(compass.position);

    if (distance < 1.5) {
      scene.remove(compass);
      compassItems.splice(i, 1);
      compassFound = true;
      goalArrow.style.display = "block";

// 以前のタイマーを解除
if (compassArrowTimer !== null) {
  clearTimeout(compassArrowTimer);
}

// 5秒後に矢印を消す
compassArrowTimer = setTimeout(() => {
  goalArrow.style.display = "none";
  compassFound = false;
  compassArrowTimer = null;
}, 10000);
    }
  }
}

// ゴール方向に矢印を向ける
function updateGoalArrow() {
  const direction = new THREE.Vector3()
    .subVectors(goalPosition, camera.position);

  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);

  const targetAngle = Math.atan2(direction.x, -direction.z);
  const cameraAngle = Math.atan2(forward.x, -forward.z);

  let angle = targetAngle - cameraAngle;
  angle = Math.atan2(Math.sin(angle), Math.cos(angle));

  goalArrow.style.transform =
    `translateX(-50%) rotate(${angle * 180 / Math.PI}deg)`;
}
// 天井に蛍光灯を一定間隔で配置
for (let z = 2; z < mazeSize; z += 6) {
  for (let x = 2; x < mazeSize; x += 6) {
    const lightX = startX + x * cellSize;
    const lightZ = startZ + z * cellSize;

    // 蛍光灯本体
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.08, 1.2),
      new THREE.MeshBasicMaterial({
        color: 0xfff6d5
      })
    );

    lamp.position.set(lightX, 3.85, lightZ);
    scene.add(lamp);

    // 蛍光灯の光
if (x % 24 === 2 && z % 24 === 2) {
  const lampLight = new THREE.PointLight(
    0xfff2cf,
    1.8,
    30
  );

      lampLight.position.set(lightX, 3.5, lightZ);
      scene.add(lampLight);
    }
  }
}
for (let z = 0; z < mazeSize; z++) {
  for (let x = 0; x < mazeSize; x++) {
    if (maze[z][x] === 1) {
      createWall(
        startX + x * cellSize,
        startZ + z * cellSize
      );
    }
  }
}
// プレイヤーの視点
// スタート地点（マップ中央の広場）
camera.position.set(
  startX + center * cellSize,
  1.7,
  startZ + center * cellSize
);

// 画面サイズ変更に対応
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ゲーム開始時刻
let gameStartTime = 0;
let gameStarted = false;

// クリア判定
let gameCleared = false;
let gameOver = false;

// スタート画面
const startScreen = document.createElement("div");

startScreen.style.cssText = `
  position: fixed;
  inset: 0;
  z-index: 30000;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: rgba(10, 10, 10, 0.95);
  color: white;
  font-family: sans-serif;
`;

startScreen.innerHTML = `
  <h1 style="
    font-size: 52px;
    letter-spacing: 6px;
    color: #e5d5a0;
    text-shadow: 0 0 20px #c5a85a;
  ">BACKROOMS</h1>

  <p style="font-size: 18px; color: #aaa;">
    10 MINUTES. SURVIVE.
  </p>

  <button id="startButton" style="
    margin-top: 35px;
    padding: 18px 55px;
    font-size: 24px;
    font-weight: bold;
    color: white;
    background: #8b0000;
    border: 2px solid #ff4444;
    border-radius: 8px;
    cursor: pointer;
  ">GAME START</button>
`;

document.body.appendChild(startScreen);

// スタートボタン
document.getElementById("startButton").addEventListener("click", () => {
  gameStarted = true;
  gameStartTime = performance.now();
  startScreen.remove();
});
// 鬼の管理
const ghosts = [];
let lastGhostSpawnTime = 0;
// 鬼を1体出現させる
function spawnGhost() {
  console.log("鬼の出現処理が呼ばれました");
  if (!ghostModel) {
    console.warn("鬼モデルがまだ読み込まれていません");
    return;
  }

  let x, z;

  do {
    x = Math.floor(Math.random() * mazeSize);
    z = Math.floor(Math.random() * mazeSize);
  } while (
    maze[z][x] !== 0 ||
    Math.abs(x - center) < 5 ||
    Math.abs(z - center) < 5
  );

  // アニメーション対応の複製
  const ghost = new THREE.Group();
  const model = clone(ghostModel);

  // モデルの大きさを調整
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());

  model.scale.setScalar(2.2 / size.y);
  console.log("鬼モデルのサイズ:", size);
  console.log("鬼モデルの倍率:", model.scale);
  // 地面に接地させる
  const adjustedBox = new THREE.Box3().setFromObject(model);
  const modelCenter = adjustedBox.getCenter(new THREE.Vector3());

  model.position.x -= modelCenter.x;
  model.position.y -= adjustedBox.min.y;
  model.position.z -= modelCenter.z;

  ghost.add(model);
// 鬼のアニメーションを設定
const mixer = new THREE.AnimationMixer(model);
const actions = {};

for (const clip of ghostAnimations) {
  actions[clip.name] = mixer.clipAction(clip);
}

// 最初は待機アニメーション
if (actions["Idle"]) {
  actions["Idle"].play();
}

ghost.userData.mixer = mixer;
ghost.userData.actions = actions;
ghost.userData.currentAction = "Idle";
  ghost.position.set(
    startX + x * cellSize,
    0,
    startZ + z * cellSize
  );

  scene.add(ghost);
  ghosts.push(ghost);
  ghost.traverse((obj) => {
  if (obj.isMesh) {
    obj.material = obj.material.clone();
    obj.material.transparent = false;
    obj.material.opacity = 1;
    obj.material.side = THREE.DoubleSide;
  }
});
  console.log("鬼を配置しました", ghost.position);
showGhostSpawnEffect();
}

// 鬼出現時の緊張エフェクト
function showGhostSpawnEffect() {
  const effect = document.createElement("div");

  effect.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 9000;
    pointer-events: none;
    background: radial-gradient(
      ellipse at center,
      transparent 45%,
      rgba(150, 0, 0, 0.15) 65%,
      rgba(180, 0, 0, 0.85) 100%
    );
    animation: ghostWarning 1.8s ease-in-out;
  `;

  const style = document.createElement("style");
  style.textContent = `
    @keyframes ghostWarning {
      0% { opacity: 0; }
      20% { opacity: 1; }
      40% { opacity: 0.3; }
      60% { opacity: 1; }
      100% { opacity: 0; }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(effect);

  setTimeout(() => {
    effect.remove();
    style.remove();
  }, 1800);
}
// 捕獲時の恐怖効果音
function playCaughtSound() {
  const AudioContext =
    window.AudioContext || window.webkitAudioContext;

  const audio = new AudioContext();
  audio.resume();

  // 低い衝撃音
  const bass = audio.createOscillator();
  const bassGain = audio.createGain();

  bass.type = "sawtooth";
  bass.frequency.setValueAtTime(90, audio.currentTime);
  bass.frequency.exponentialRampToValueAtTime(
    25,
    audio.currentTime + 1
  );

  bassGain.gain.setValueAtTime(0.5, audio.currentTime);
  bassGain.gain.exponentialRampToValueAtTime(
    0.001,
    audio.currentTime + 1
  );

  bass.connect(bassGain);
  bassGain.connect(audio.destination);

  bass.start();
  bass.stop(audio.currentTime + 1);

  // 高い悲鳴のような音
  const scream = audio.createOscillator();
  const screamGain = audio.createGain();

  scream.type = "sawtooth";
  scream.frequency.setValueAtTime(850, audio.currentTime);
  scream.frequency.exponentialRampToValueAtTime(
    130,
    audio.currentTime + 0.5
  );

  screamGain.gain.setValueAtTime(0.2, audio.currentTime);
  screamGain.gain.exponentialRampToValueAtTime(
    0.001,
    audio.currentTime + 0.5
  );

  scream.connect(screamGain);
  screamGain.connect(audio.destination);

  scream.start();
  scream.stop(audio.currentTime + 0.5);

  setTimeout(() => audio.close(), 1500);
}
// 捕獲時のジャンプスケア演出
function showJumpScare(ghost) {
  const scareScene = new THREE.Scene();

  const scareCamera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );

  const scareRenderer = new THREE.WebGLRenderer({
    alpha: false,
    antialias: true
  });

  scareRenderer.setSize(window.innerWidth, window.innerHeight);
  scareRenderer.setClearColor(0x050000);

  const scareOverlay = document.createElement("div");

  scareOverlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 20000;
    background: black;
  `;

  scareOverlay.appendChild(scareRenderer.domElement);
  document.body.appendChild(scareOverlay);

  scareScene.add(new THREE.AmbientLight(0xffffff, 2));

  const redLight = new THREE.PointLight(0xff0000, 5, 20);
  redLight.position.set(0, 2, 3);
  scareScene.add(redLight);

  const scaryGhost = clone(ghost.children[0]);
  scaryGhost.position.set(0, 0, 0);
  scaryGhost.rotation.y = 0;
  scareScene.add(scaryGhost);

  scareCamera.position.set(0, 1.6, 3);
  scareCamera.lookAt(0, 1.5, 0);

  const start = performance.now();

  function scareAnimate() {
    const elapsed = performance.now() - start;

   scaryGhost.scale.setScalar(1);

scareCamera.position.z =
  Math.max(1.0, 5 - elapsed / 400);

    scareCamera.lookAt(0, 1.5, 0);

    scareRenderer.render(scareScene, scareCamera);

    if (elapsed < 1000) {
      requestAnimationFrame(scareAnimate);
    } else {
      scareOverlay.remove();
      scareRenderer.dispose();
    }
  }

  scareAnimate();
}
// 鬼の追跡AI
function updateGhosts(deltaTime) {
  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];

  const playerX = Math.round(
    (camera.position.x - startX) / cellSize
  );
  const playerZ = Math.round(
    (camera.position.z - startZ) / cellSize
  );

  for (const ghost of ghosts) {
    // 鬼のアニメーションを更新
if (ghost.userData.mixer) {
  ghost.userData.mixer.update(deltaTime);
}
    const ghostX = Math.round(
      (ghost.position.x - startX) / cellSize
    );
    const ghostZ = Math.round(
      (ghost.position.z - startZ) / cellSize
    );

    const queue = [[ghostX, ghostZ]];
    const visited = new Set();
    const previous = new Map();

    const key = (x, z) => `${x},${z}`;

    visited.add(key(ghostX, ghostZ));

    while (queue.length > 0) {
      const [x, z] = queue.shift();

      if (x === playerX && z === playerZ) break;

      for (const [dx, dz] of directions) {
        const nx = x + dx;
        const nz = z + dz;
        const nextKey = key(nx, nz);

        if (
          nx < 0 || nz < 0 ||
          nx >= mazeSize || nz >= mazeSize ||
          maze[nz][nx] !== 0 ||
          visited.has(nextKey)
        ) continue;

        visited.add(nextKey);
        previous.set(nextKey, key(x, z));
        queue.push([nx, nz]);
      }
    }

    let current = key(playerX, playerZ);

    if (!visited.has(current)) continue;

    let parent = previous.get(current);

    while (parent && parent !== key(ghostX, ghostZ)) {
      current = parent;
      parent = previous.get(current);
    }

    const [targetX, targetZ] = current.split(",").map(Number);

    // プレイヤーのいるマスまで来たら、実際の位置を目指す
const targetPosition = new THREE.Vector3(
  startX + targetX * cellSize,
  ghost.position.y,
  startZ + targetZ * cellSize
);

if (ghostX === playerX && ghostZ === playerZ) {
  targetPosition.x = camera.position.x;
  targetPosition.z = camera.position.z;
}

const direction = targetPosition.sub(ghost.position);
direction.y = 0;

// 移動状態に合わせてアニメーションを切り替える
const isMoving = direction.length() > 0.05;
const nextActionName = isMoving ? "Walk" : "Idle";

if (
  ghost.userData.currentAction !== nextActionName &&
  ghost.userData.actions[nextActionName]
) {
  const oldAction =
    ghost.userData.actions[ghost.userData.currentAction];

  const newAction =
    ghost.userData.actions[nextActionName];

  if (oldAction) {
    oldAction.fadeOut(0.2);
  }

  newAction.reset().fadeIn(0.2).play();
  ghost.userData.currentAction = nextActionName;
}

// 鬼を移動させる
if (isMoving) {
  direction.normalize();

  const speed = 6.5;

  ghost.position.addScaledVector(
    direction,
    speed * deltaTime
  );

  ghost.rotation.y = Math.atan2(
    direction.x,
    direction.z
  );
}

// 捕獲判定（移動が止まっていても毎回確認）
const dx = ghost.position.x - camera.position.x;
const dz = ghost.position.z - camera.position.z;
const distance = Math.sqrt(dx * dx + dz * dz);

if (distance < 1.5 && !gameOver && !gameCleared) {
  gameOver = true;

  // 捕獲音を再生
  playCaughtSound();

  document.exitPointerLock?.();
  
  showJumpScare(ghost);
 
  const overlay = document.createElement("div");

 overlay.style.cssText = `
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  justify-content: center;
  align-items: center;
  background: rgba(180, 0, 0, 0.95);
  color: white;
  font-size: 72px;
  font-weight: bold;
  font-family: sans-serif;
  animation: caughtFlash 0.25s infinite alternate;
  text-shadow: 0 0 25px red;
`;

overlay.innerHTML = `
  <div style="text-align:center;">
    <div style="
      font-size: 76px;
      color: #ff0000;
      letter-spacing: 8px;
      text-shadow: 0 0 20px red, 0 0 50px darkred;
    ">CAUGHT!</div>

    <div style="
      font-size: 42px;
      margin-top: 25px;
      letter-spacing: 5px;
    ">GAME OVER</div>

    <div style="
      font-size: 18px;
      margin-top: 30px;
      color: #cccccc;
    ">YOU WERE FOUND...</div>
  </div>
`;

const caughtStyle = document.createElement("style");
caughtStyle.textContent = `
  @keyframes caughtFlash {
    0% {
      background: rgba(180, 0, 0, 0.95);
      opacity: 1;
    }
    100% {
      background: rgba(255, 0, 0, 0.45);
      opacity: 0.65;
    }
  }
`;

caughtStyle.textContent += `
  @keyframes caughtShake {
    0%, 100% { transform: translate(0, 0); }
    20% { transform: translate(-12px, 8px); }
    40% { transform: translate(12px, -8px); }
    60% { transform: translate(-10px, -6px); }
    80% { transform: translate(10px, 6px); }
  }
`;

document.head.appendChild(caughtStyle);

renderer.domElement.style.animation =
  "caughtShake 0.08s infinite";

document.body.appendChild(overlay);

// タイトルへ戻るボタン
const returnButton = document.createElement("button");

returnButton.textContent = "TITLE";

returnButton.style.cssText = `
  margin-top: 45px;
  padding: 16px 45px;
  font-size: 22px;
  font-weight: bold;
  color: white;
  background: #222;
  border: 2px solid white;
  border-radius: 8px;
  cursor: pointer;
`;

returnButton.addEventListener("click", () => {
  location.reload();
});

overlay.appendChild(returnButton);
}


    }
  }

// ゴールに触れたか確認
function checkGoal() {
  if (gameCleared || gameOver) return;

  const dx = camera.position.x - goalPosition.x;
  const dz = camera.position.z - goalPosition.z;
  const distance = Math.sqrt(dx * dx + dz * dz);

  if (distance < 1.5) {
    gameCleared = true;
    window.startClearSequence();
  }
}
// 描画
let previousTime = performance.now();

function animate() {
  requestAnimationFrame(animate);

  if (gameOver) return;

  // スタートボタンが押されるまでゲームを停止
  if (!gameStarted) {
    renderer.render(scene, camera);
    return;
  }

  const currentTime = performance.now();

  const deltaTime = Math.min(
    (currentTime - previousTime) / 1000,
    0.05
  );

  previousTime = currentTime;

  movePlayer(deltaTime);
  updateGhosts(deltaTime);
  // 10分経過でゲームオーバー
const elapsedTime = (currentTime - gameStartTime) / 1000;
// 10分経過でタイムアップ
if (elapsedTime >= 600 && !gameOver && !gameCleared) {
  gameOver = true;

  document.exitPointerLock?.();

  const timeUpOverlay = document.createElement("div");

  timeUpOverlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 15000;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    background: rgba(0, 0, 0, 0.95);
    color: white;
    font-family: sans-serif;
  `;

  timeUpOverlay.innerHTML = `
    <div style="
      font-size: 72px;
      color: #ff3333;
      font-weight: bold;
      text-shadow: 0 0 25px red;
    ">TIME UP</div>

    <div style="font-size: 32px; margin-top: 20px;">
      GAME OVER
    </div>
  `;

  const button = document.createElement("button");
  button.textContent = "TITLE";

  button.style.cssText = `
    margin-top: 45px;
    padding: 16px 45px;
    font-size: 22px;
    color: white;
    background: #222;
    border: 2px solid white;
    border-radius: 8px;
    cursor: pointer;
  `;

  button.addEventListener("click", () => {
    location.reload();
  });

  timeUpOverlay.appendChild(button);
  document.body.appendChild(timeUpOverlay);
}
// 30秒ごとに鬼を2体出現させる（最大10体）
if (
  elapsedTime - lastGhostSpawnTime >= 30 &&
  ghosts.length < 10 &&
  !gameOver &&
  !gameCleared
) {
  for (let i = 0; i < 2 && ghosts.length < 10; i++) {
    spawnGhost();
  }

  lastGhostSpawnTime = elapsedTime;
}
// クリア演出とリザルト画面
window.startClearSequence = function() {
  document.exitPointerLock?.();

  const clearTime = (performance.now() - gameStartTime) / 1000;
  const minutes = Math.floor(clearTime / 60);
  const seconds = (clearTime % 60).toFixed(2);
// CLEAR文字の発光アニメーション
const clearStyle = document.createElement("style");
clearStyle.textContent = `
  @keyframes clearPulse {
    from {
      transform: scale(1);
      text-shadow: 0 0 10px white, 0 0 25px #ffe6a3;
    }
    to {
      transform: scale(1.08);
      text-shadow: 0 0 25px white, 0 0 60px orange, 0 0 100px gold;
    }
  }
`;
document.head.appendChild(clearStyle);
  const overlay = document.createElement("div");

  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    justify-content: center;
    align-items: center;
    flex-direction: column;
    background: white;
    color: white;
    font-family: sans-serif;
    opacity: 0;
    transition: opacity 0.15s;
    box-shadow: inset 0 0 150px white;
  `;

  overlay.innerHTML = `
    <div id="clearTitle" style="
      font-size: 72px;
      font-weight: bold;
      color: #ffffff;
-webkit-text-stroke: 2px #ffb52e;
text-shadow: 0 0 15px white, 0 0 35px #ffb52e, 0 0 70px orange;
      transform: scale(0.2);
      transition: transform 1s;
    ">CLEAR!</div>
  `;

  document.body.appendChild(overlay);

requestAnimationFrame(() => {
  overlay.style.opacity = "1";

  overlay.animate(
    [
      { filter: "brightness(1)", opacity: 0 },
      { filter: "brightness(3)", opacity: 1 },
      { filter: "brightness(1)", opacity: 1 }
    ],
    {
      duration: 1200,
      easing: "ease-out"
    }
  );

  const title = overlay.querySelector("#clearTitle");
  title.style.transform = "scale(1.3)";
  title.style.textShadow = "0 0 40px white, 0 0 80px white";
});
// 閃光が落ち着く
setTimeout(() => {
  overlay.style.transition = "background 1.5s";
  overlay.style.background = "rgba(5, 5, 15, 0.96)";
}, 700);
  setTimeout(() => {
    overlay.innerHTML = `
     <div style="
  font-size: 72px;
  font-weight: 900;
  color: white;
  margin-bottom: 30px;
  text-shadow:
    0 0 10px white,
    0 0 25px #ffe6a3,
    0 0 50px orange;
  animation: clearPulse 1.2s infinite alternate;
">
  CLEAR!
</div>
      <div style="font-size: 28px; margin-bottom: 15px;">
        CLEAR TIME
      </div>
      <div style="font-size: 52px; font-weight: bold;">
        ${minutes}:${seconds.padStart(5, "0")}
      </div>
    `;

    // タイトルに戻るボタン
    const returnButton = document.createElement("button");
    returnButton.textContent = "TITLE";

    returnButton.style.cssText = `
      margin-top: 40px;
      padding: 16px 45px;
      font-size: 22px;
      font-weight: bold;
      color: white;
      background: #222;
      border: 2px solid white;
      border-radius: 8px;
      cursor: pointer;
    `;

    returnButton.addEventListener("click", () => {
      location.reload();
    });

    overlay.appendChild(returnButton);

  }, 2500);
};
  checkGoal();
checkCompassItems();
  if (compassFound) updateGoalArrow();
 // 異空間が脈打つ演出
  const pulse = 1 + Math.sin(currentTime * 0.004) * 0.08;
  portal.scale.set(pulse, pulse, 1);
  renderer.render(scene, camera);
}
// キーボード操作
const keys = {};
// マウスで視点を操作
// スタート時の向きをランダムに決定
const startDirections = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0]
];

const startDirection =
  startDirections[Math.floor(Math.random() * startDirections.length)];

let yaw = Math.atan2(
  -startDirection[0],
  -startDirection[1]
);

let pitch = 0;

camera.rotation.order = "YXZ";
camera.rotation.y = yaw;

renderer.domElement.addEventListener("click", () => {
  renderer.domElement.requestPointerLock();
});

document.addEventListener("mousemove", (event) => {
  if (document.pointerLockElement === renderer.domElement) {
    yaw -= event.movementX * 0.002;
    pitch -= event.movementY * 0.002;

    pitch = Math.max(-1.5, Math.min(1.5, pitch));

    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }
});
document.addEventListener("keydown", (event) => {
  const keyMap = {
    KeyW: "w",
    KeyA: "a",
    KeyS: "s",
    KeyD: "d",
    ShiftLeft: "shift",
    ShiftRight: "shift",
    ControlLeft: "control",
    ControlRight: "control"
  };

  const key = keyMap[event.code];

  if (key) {
    keys[key] = true;
    event.preventDefault();
  }
});

document.addEventListener("keyup", (event) => {
  const keyMap = {
    KeyW: "w",
    KeyA: "a",
    KeyS: "s",
    KeyD: "d",
    ShiftLeft: "shift",
    ShiftRight: "shift",
    ControlLeft: "control",
    ControlRight: "control"
  };

  const key = keyMap[event.code];

  if (key) {
    keys[key] = false;
    event.preventDefault();
  }
});

window.addEventListener("blur", () => {
  Object.keys(keys).forEach(key => {
    keys[key] = false;
  });
});

// プレイヤーの移動
// スタミナ
let stamina = 100;
const maxStamina = 100;
let staminaExhausted = false;
// スタミナ表示
document.body.insertAdjacentHTML("beforeend", `
  <div id="staminaDisplay">
    <div id="staminaBar">
      <div id="staminaFill"></div>
    </div>
  </div>
`);

const staminaStyle = document.createElement("style");

staminaStyle.textContent = `
  #staminaDisplay {
    position: fixed;
    top: 25px;
    left: 25px;
    width: 200px;
    z-index: 20;
    color: white;
    font-family: Arial, sans-serif;
    pointer-events: none;
  }

  #staminaLabel {
    font-size: 14px;
    margin-bottom: 6px;
    text-shadow: 1px 1px 3px black;
  }

  #staminaBar {
    width: 100%;
    height: 12px;
    background: rgba(0, 0, 0, 0.7);
    border: 1px solid white;
    border-radius: 4px;
    overflow: hidden;
  }

  #staminaFill {
    width: 100%;
    height: 100%;
    background: #d6e6a0;
    transition: width 0.1s linear;
  }
`;

document.head.appendChild(staminaStyle);
function movePlayer(deltaTime) {
const isRunning = keys["shift"] && stamina > 0 && !staminaExhausted;
const speed = isRunning ? 0.15 : 0.08;
// しゃがみ
const isCrouching = keys["control"];
const targetHeight = isCrouching ? 0.9 : 1.7;

camera.position.y += (targetHeight - camera.position.y) * 0.2;
// スタミナの増減（時間経過で計算）
if (isRunning) {
  stamina = Math.max(0, stamina - 30 * deltaTime);

  if (stamina <= 0) {
    staminaExhausted = true;
  }
} else {
  stamina = Math.min(maxStamina, stamina + 12 * deltaTime);

  if (stamina >= maxStamina) {
    staminaExhausted = false;
  }
}

// スタミナゲージを更新
const staminaFill = document.getElementById("staminaFill");
staminaFill.style.width = `${stamina}%`;
staminaFill.style.background = staminaExhausted ? "#ff2222" : "#d6e6a0";

 const forward = new THREE.Vector3();
camera.getWorldDirection(forward);
forward.y = 0;
forward.normalize();

const right = new THREE.Vector3();
right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

const moveX = (keys["d"] ? 1 : 0) - (keys["a"] ? 1 : 0);
const moveZ = (keys["w"] ? 1 : 0) - (keys["s"] ? 1 : 0);

const movement = new THREE.Vector3();

movement.addScaledVector(forward, moveZ * speed * deltaTime * 60);
movement.addScaledVector(right, moveX * speed * deltaTime * 60);

const nextPosition = camera.position.clone();
nextPosition.add(movement);

const playerBox = new THREE.Box3();
const wallBox = new THREE.Box3();

playerBox.setFromCenterAndSize(
  nextPosition,
  new THREE.Vector3(0.6, 1.7, 0.6)
);

let blocked = false;

for (const wall of walls) {
  wallBox.setFromObject(wall);

  if (playerBox.intersectsBox(wallBox)) {
    blocked = true;
    break;
  }
}

const nextX = camera.position.clone();
nextX.x = nextPosition.x;

const nextZ = camera.position.clone();
nextZ.z = nextPosition.z;

let blockedX = false;
let blockedZ = false;

for (const wall of walls) {
  wallBox.setFromObject(wall);

  playerBox.setFromCenterAndSize(
    nextX,
    new THREE.Vector3(0.6, 1.7, 0.6)
  );

  if (playerBox.intersectsBox(wallBox)) {
    blockedX = true;
  }

  playerBox.setFromCenterAndSize(
    nextZ,
    new THREE.Vector3(0.6, 1.7, 0.6)
  );

  if (playerBox.intersectsBox(wallBox)) {
    blockedZ = true;
  }
}

if (!blockedX) {
  camera.position.x = nextPosition.x;
}

if (!blockedZ) {
  camera.position.z = nextPosition.z;
}
}
animate();
// スマホ用操作画面
document.body.insertAdjacentHTML("beforeend", `
  <div id="mobileControls">
    <div id="joystick">
      <div id="joystickKnob"></div>
    </div>
    <button id="runButton">走る</button>
    <button id="crouchButton">しゃがむ</button>
  </div>
`);
const mobileStyle = document.createElement("style");

mobileStyle.textContent = `
 #mobileControls {
  display: none;
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  pointer-events: none;
  z-index: 10;
  overflow: hidden;
  touch-action: none;
}

  #joystick {
    position: absolute;
    left: 30px;
    bottom: 35px;
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background: rgba(255,255,255,0.25);
    border: 2px solid white;
    pointer-events: auto;
    touch-action: none;
  }

  #joystickKnob {
    position: absolute;
    left: 35px;
    top: 35px;
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background: rgba(255,255,255,0.7);
  }

  #runButton, #crouchButton {
    position: absolute;
    right: 25px;
    width: 85px;
    height: 65px;
    border-radius: 15px;
    color: white;
    background: rgba(40,40,40,0.7);
    border: 2px solid white;
    font-size: 16px;
    pointer-events: auto;
    touch-action: none;
  }

  #runButton {
    bottom: 110px;
  }

  #crouchButton {
    bottom: 30px;
  }
    @media (orientation: landscape) and (hover: none) {
    #mobileControls {
      display: block;
    }
  }

  @media (orientation: portrait) {
    #mobileControls {
      display: none;
    }
  }
  `;

document.head.appendChild(mobileStyle);
// スマホ用スティック操作
const joystick = document.getElementById("joystick");
const knob = document.getElementById("joystickKnob");

let joystickTouchId = null;

function moveJoystick(event) {
  event.preventDefault();

  const touch = Array.from(event.touches).find(
    t => t.identifier === joystickTouchId
  );

  if (!touch) return;

  const rect = joystick.getBoundingClientRect();

  let x = touch.clientX - (rect.left + rect.width / 2);
  let y = touch.clientY - (rect.top + rect.height / 2);

  const distance = Math.sqrt(x * x + y * y);
  const maxDistance = 35;

  if (distance > maxDistance) {
    x = x / distance * maxDistance;
    y = y / distance * maxDistance;
  }

  knob.style.transform = `translate(${x}px, ${y}px)`;

  keys["w"] = y < -15;
  keys["s"] = y > 15;
  keys["a"] = x < -15;
  keys["d"] = x > 15;
}

function stopJoystick(event) {
  const ended = Array.from(event.changedTouches).some(
    t => t.identifier === joystickTouchId
  );

  if (!ended) return;

  joystickTouchId = null;

  knob.style.transform = "translate(0px, 0px)";
  keys["w"] = false;
  keys["s"] = false;
  keys["a"] = false;
  keys["d"] = false;
}

joystick.addEventListener("touchstart", (event) => {
  event.preventDefault();

  if (joystickTouchId !== null) return;

  joystickTouchId = event.changedTouches[0].identifier;
  moveJoystick(event);
}, { passive: false });

joystick.addEventListener("touchmove", moveJoystick, { passive: false });
joystick.addEventListener("touchend", stopJoystick);
joystick.addEventListener("touchcancel", stopJoystick);
// タッチ操作ができる端末で表示

// スマホ用の視点移動エリア
const lookArea = document.createElement("div");

lookArea.style.position = "fixed";
lookArea.style.top = "0";
lookArea.style.right = "0";
lookArea.style.width = "50%";
lookArea.style.left = "50%";
lookArea.style.height = "100%";
lookArea.style.display = window.matchMedia("(hover: none) and (pointer: coarse)").matches ? "block" : "none";
lookArea.style.zIndex = "5";
lookArea.style.touchAction = "none";

document.body.appendChild(lookArea);
// スマホでの視点移動
// スマホでの視点移動（同時操作対応）
let lookTouchId = null;
let lookTouchX = 0;
let lookTouchY = 0;

// 右側を触ったときに視点移動を開始
lookArea.addEventListener("touchstart", (event) => {
  event.preventDefault();

  if (lookTouchId !== null) return;

  const touch = event.changedTouches[0];

  lookTouchId = touch.identifier;
  lookTouchX = touch.clientX;
  lookTouchY = touch.clientY;
}, { passive: false });

// 画面全体で指の動きを監視
document.addEventListener("touchmove", (event) => {
  if (lookTouchId === null) return;

  const touch = Array.from(event.touches).find(
    t => t.identifier === lookTouchId
  );

  if (!touch) return;

  event.preventDefault();

  const deltaX = touch.clientX - lookTouchX;
  const deltaY = touch.clientY - lookTouchY;

  yaw -= deltaX * 0.005;
  pitch -= deltaY * 0.005;

  pitch = Math.max(-1.5, Math.min(1.5, pitch));

  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  lookTouchX = touch.clientX;
  lookTouchY = touch.clientY;
}, { passive: false });

// 右側の指を離したとき
document.addEventListener("touchend", (event) => {
  const ended = Array.from(event.changedTouches).some(
    t => t.identifier === lookTouchId
  );

  if (ended) {
    lookTouchId = null;
  }
});

// タッチがキャンセルされたとき
document.addEventListener("touchcancel", (event) => {
  const ended = Array.from(event.changedTouches).some(
    t => t.identifier === lookTouchId
  );

  if (ended) {
    lookTouchId = null;
  }
});
// スマホ用の走るボタン
const runButton = document.getElementById("runButton");

runButton.addEventListener("touchstart", (event) => {
  event.preventDefault();
  keys["shift"] = true;
}, { passive: false });

runButton.addEventListener("touchend", () => {
  keys["shift"] = false;
});

runButton.addEventListener("touchcancel", () => {
  keys["shift"] = false;
});

// スマホ用のしゃがむボタン
const crouchButton = document.getElementById("crouchButton");

crouchButton.addEventListener("touchstart", (event) => {
  event.preventDefault();
  keys["control"] = true;
}, { passive: false });

crouchButton.addEventListener("touchend", () => {
  keys["control"] = false;
});

crouchButton.addEventListener("touchcancel", () => {
  keys["control"] = false;
});

