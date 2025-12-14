import * as THREE from 'three';

let scene, camera, renderer;
let player;
let starField;
const keys = {};

let gameActive = false;
let score = 0;
let lives = 3;
let obstacles = [];

const PLAYER_SPEED = 0.15;
const BOUNDARY_X = 8;
const BOUNDARY_Y = 4;
let obstacleSpeed = 0.2;
const BASE_OBSTACLE_SPEED = 0.2;
const SPAWN_RATE_BASE = 0.08;
let spawnRate = SPAWN_RATE_BASE;

const uiContainer = document.getElementById('ui');
let scoreElement, livesElement, startScreen, gameOverScreen, finalScoreElement;

function init() {
    setupUI();

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.05);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;
    camera.position.y = 1;


    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    document.getElementById('game-container').appendChild(renderer.domElement);

    
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(0, 10, 5);
    scene.add(directionalLight);

    createPlayer();


    createStarField();


    window.addEventListener('resize', onWindowResize, false);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', (e) => keys[e.code] = false);

    animate();
}

function setupUI() {
    uiContainer.innerHTML = `
        <div id="score-board" style="display: none; font-size: 24px; font-weight: bold; pointer-events: none; position: absolute; top: 20px; left: 20px;">Score: <span id="score">0</span></div>
        <div id="lives-board" style="display: none; font-size: 24px; font-weight: bold; pointer-events: none; position: absolute; top: 20px; right: 20px;">Lives: <span id="lives">3</span></div>
        <div id="start-screen" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; pointer-events: auto;">
            <h1 style="font-size: 48px; margin-bottom: 20px;">COSMIC DODGE</h1>
            <p style="font-size: 18px;">Arrow Keys / WASD to Move</p>
            <button id="start-btn" style="padding: 10px 20px; font-size: 20px; cursor: pointer; background: #00ffff; border: none; border-radius: 5px;">START GAME</button>
        </div>
        <div id="game-over-screen" style="display: none; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; pointer-events: auto;">
            <h1 style="font-size: 48px; color: #ff4444; margin-bottom: 20px;">GAME OVER</h1>
            <p style="font-size: 24px; margin-bottom: 20px;">Final Score: <span id="final-score">0</span></p>
            <button id="restart-btn" style="padding: 10px 20px; font-size: 20px; cursor: pointer; background: #00ffff; border: none; border-radius: 5px;">TRY AGAIN</button>
        </div>
    `;

    scoreElement = document.getElementById('score');
    livesElement = document.getElementById('lives');
    startScreen = document.getElementById('start-screen');
    gameOverScreen = document.getElementById('game-over-screen');
    finalScoreElement = document.getElementById('final-score');

    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('restart-btn').addEventListener('click', resetGame);
}

function startGame() {
    gameActive = true;
    score = 0;
    lives = 3;
    obstacleSpeed = BASE_OBSTACLE_SPEED;
    spawnRate = SPAWN_RATE_BASE;
    scoreElement.innerText = score;
    livesElement.innerText = lives;
    
    startScreen.style.display = 'none';
    gameOverScreen.style.display = 'none';
    document.getElementById('score-board').style.display = 'block';
    document.getElementById('lives-board').style.display = 'block';

    // Reset player position
    player.position.set(0, 0, 0);
    player.rotation.set(0, 0, 0);

    // Clear obstacles
    obstacles.forEach(obs => scene.remove(obs));
    obstacles = [];
}

function resetGame() {
    startGame();
}

function createPlayer() {
    const geometry = new THREE.ConeGeometry(0.5, 1.5, 8);
    geometry.rotateX(Math.PI / 2); 
    const material = new THREE.MeshPhongMaterial({ color: 0x00ffff, flatShading: true });
    player = new THREE.Mesh(geometry, material);
    scene.add(player);
}

function createStarField() {
    const geometry = new THREE.BufferGeometry();
    const count = 2000;
    const positions = new Float32Array(count * 3);
    
    for(let i = 0; i < count * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 100;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ color: 0xffffff, size: 0.1 });
    starField = new THREE.Points(geometry, material);
    scene.add(starField);
}

function spawnObstacle() {
    const colors = [0xff4444, 0x44ff44, 0x4444ff, 0xffff44, 0xff44ff, 0x44ffff, 0xff8844];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    // Size between 0.3 and 1.0
    const size = Math.random() * 0.7 + 0.3; 
    
    let geometry;
    const shapeType = Math.floor(Math.random() * 5);
    
    switch(shapeType) {
        case 0: // Box
            geometry = new THREE.BoxGeometry(size * 1.5, size * 1.5, size * 1.5);
            break;
        case 1: // Sphere
            geometry = new THREE.SphereGeometry(size, 16, 16);
            break;
        case 2: // Icosahedron
            geometry = new THREE.IcosahedronGeometry(size, 0);
            break;
        case 3: // Tetrahedron
            geometry = new THREE.TetrahedronGeometry(size, 0);
            break;
        case 4: // Octahedron
            geometry = new THREE.OctahedronGeometry(size, 0);
            break;
    }

    const material = new THREE.MeshPhongMaterial({ color: color, flatShading: true });
    const obstacle = new THREE.Mesh(geometry, material);
    
    obstacle.position.z = -50; // Start far away
    obstacle.position.x = (Math.random() - 0.5) * 20;
    obstacle.position.y = (Math.random() - 0.5) * 10;
    
    // Random rotation speed
    obstacle.userData = {
        rotX: Math.random() * 0.1,
        rotY: Math.random() * 0.1,
        radius: size
    };
    
    obstacles.push(obstacle);
    scene.add(obstacle);
}

function handleKeyDown(e) {
    keys[e.code] = true;
}

function updatePlayer() {
    if (!gameActive || !player) return;

    if (keys['ArrowLeft'] || keys['KeyA']) player.position.x -= PLAYER_SPEED;
    if (keys['ArrowRight'] || keys['KeyD']) player.position.x += PLAYER_SPEED;
    if (keys['ArrowUp'] || keys['KeyW']) player.position.y += PLAYER_SPEED;
    if (keys['ArrowDown'] || keys['KeyS']) player.position.y -= PLAYER_SPEED;

    // Boundaries
    player.position.x = Math.max(-BOUNDARY_X, Math.min(BOUNDARY_X, player.position.x));
    player.position.y = Math.max(-BOUNDARY_Y, Math.min(BOUNDARY_Y, player.position.y));

    // Simple banking effect
    player.rotation.z = -player.position.x * 0.1;
    player.rotation.x = player.position.y * 0.1;
}

function updateEnvironment() {
    if (starField) {
        const positions = starField.geometry.attributes.position.array;
        for(let i = 2; i < positions.length; i+=3) {
            positions[i] += (gameActive ? obstacleSpeed * 2 : 0.05); // Move faster when playing
            if (positions[i] > 10) {
                positions[i] = -90; 
            }
        }
        starField.geometry.attributes.position.needsUpdate = true;
    }
}

function updateObstacles() {
    if (!gameActive) return;

    // Difficulty scaling
    obstacleSpeed += 0.0001; 
    spawnRate += 0.00001;

    // Spawning
    if (Math.random() < spawnRate) {
        spawnObstacle();
    }

    // Moving & Removing
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obj = obstacles[i];
        obj.position.z += obstacleSpeed;
        
        obj.rotation.x += obj.userData.rotX;
        obj.rotation.y += obj.userData.rotY;

        // Collision Check
        if (checkCollision(player, obj)) {
            handleCollision(obj, i);
            continue;
        }

        // Cleanup if behind camera
        if (obj.position.z > 5) {
            scene.remove(obj);
            obstacles.splice(i, 1);
            score += 10;
            scoreElement.innerText = score;
        }
    }
}

function checkCollision(player, obstacle) {
    const dist = player.position.distanceTo(obstacle.position);
    // Player radius approx 0.5 + obstacle radius
    // We use a slight forgiveness factor (0.8) to make it feel fair
    const hitDistance = (0.5 + (obstacle.userData.radius || 0.5)) * 0.8;
    
    if (dist < hitDistance) { 
        return true; 
    }
    return false;
}

function handleCollision(obstacle, index) {
    lives--;
    livesElement.innerText = lives;

    // Remove the obstacle that hit the player
    scene.remove(obstacle);
    obstacles.splice(index, 1);

    if (lives <= 0) {
        endGame();
    }
}

function endGame() {
    gameActive = false;
    finalScoreElement.innerText = score;
    gameOverScreen.style.display = 'block';
    document.getElementById('score-board').style.display = 'none';
    document.getElementById('lives-board').style.display = 'none';
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);

    updatePlayer();
    updateEnvironment();
    updateObstacles();

    renderer.render(scene, camera);
}

init();
