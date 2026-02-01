// --- Scene ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

// --- Camera ---
const camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
camera.position.set(0, 10, 20);

// --- Renderer ---
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// --- Orbit Controls (סיבוב מצלמה חופשי) ---
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.update();

// --- Lighting ---
scene.add(new THREE.AmbientLight(0xffffff,0.6));
const dirLight = new THREE.DirectionalLight(0xffffff,1);
dirLight.position.set(5,10,7.5);
scene.add(dirLight);

// --- Stage setup ---
const stages = [
    {length:200, width:20, obstacles:15, color:0x333333},
    {length:250, width:25, obstacles:20, color:0x555555}
];

let currentStage = 0;

// --- Player Car ---
const carGeometry = new THREE.BoxGeometry(2,1,4);
const carMaterial = new THREE.MeshStandardMaterial({color:0xff0000});
const playerCar = new THREE.Mesh(carGeometry, carMaterial);
playerCar.position.set(0,0.5,0);
scene.add(playerCar);

// --- AI Cars ---
let aiCars = [];
function createAICars(count){
    aiCars.forEach(ai=>scene.remove(ai.mesh));
    aiCars=[];
    for(let i=0;i<count;i++){
        const mesh = new THREE.Mesh(carGeometry.clone(), new THREE.MeshStandardMaterial({color:Math.random()*0xffffff}));
        mesh.position.set((Math.random()-0.5)*10,0.5,-20-i*10);
        aiCars.push({mesh, speed:0.1+Math.random()*0.1});
        scene.add(mesh);
    }
}
createAICars(3);

// --- Track ---
let track;
let obstacles = [];
let finishLine;

function createStage(stageIndex){
    const stage = stages[stageIndex];

    // Track
    if(track) scene.remove(track);
    track = new THREE.BoxGeometry(stage.width,0.5,stage.length);
    const trackMat = new THREE.MeshStandardMaterial({color:stage.color});
    track = new THREE.Mesh(track, trackMat);
    track.position.set(0,-0.25,-stage.length/2);
    scene.add(track);

    // Obstacles
    obstacles.forEach(o=>scene.remove(o));
    obstacles=[];
    for(let i=0;i<stage.obstacles;i++){
        const obsGeo = new THREE.BoxGeometry(2,2,2);
        const obsMat = new THREE.MeshStandardMaterial({color:0x00ff00});
        const obs = new THREE.Mesh(obsGeo, obsMat);
        obs.position.set((Math.random()-0.5)*stage.width,1,(Math.random()*-stage.length));
        scene.add(obs);
        obstacles.push(obs);
    }

    // Finish Line
    if(finishLine) scene.remove(finishLine);
    const finishGeo = new THREE.BoxGeometry(stage.width,0.5,1);
    const finishMat = new THREE.MeshStandardMaterial({color:0xffff00});
    finishLine = new THREE.Mesh(finishGeo, finishMat);
    finishLine.position.set(0,0.25,-stage.length);
    scene.add(finishLine);

    // Reset player
    playerCar.position.set(0,0.5,0);

    // Reset AI
    createAICars(3);
}
createStage(currentStage);

// --- Controls ---
const keys = {};
document.addEventListener('keydown', e=>keys[e.key.toLowerCase()]=true);
document.addEventListener('keyup', e=>keys[e.key.toLowerCase()]=false);

const playerSpeed = 0.5;
const turnSpeed = 0.05;

// --- Animate ---
function animate(){
    requestAnimationFrame(animate);

    // Player movement
    if(keys['w']) playerCar.position.z -= playerSpeed;
    if(keys['s']) playerCar.position.z += playerSpeed;
    if(keys['a']) playerCar.position.x -= playerSpeed;
    if(keys['d']) playerCar.position.x += playerSpeed;

    // --- גבולות המפה ---
    const stage = stages[currentStage];
    const halfWidth = stage.width/2;
    const halfLength = stage.length;
    if(playerCar.position.x<-halfWidth) playerCar.position.x=-halfWidth;
    if(playerCar.position.x>halfWidth) playerCar.position.x=halfWidth;
    if(playerCar.position.z>0) playerCar.position.z=0;
    if(playerCar.position.z<-halfLength) playerCar.position.z=-halfLength;

    // AI movement
    aiCars.forEach(ai=>{
        ai.mesh.position.z += ai.speed;
        ai.mesh.position.x += (Math.random()-0.5)*0.05;
        // גבולות AI
        if(ai.mesh.position.x<-halfWidth) ai.mesh.position.x=-halfWidth;
        if(ai.mesh.position.x>halfWidth) ai.mesh.position.x=halfWidth;
        if(ai.mesh.position.z>0) ai.mesh.position.z=-halfLength;
    });

    // Check Finish Line
    if(playerCar.position.z <= -stage.length){
        currentStage++;
        if(currentStage >= stages.length) currentStage=0;
        createStage(currentStage);
    }

    // Camera follow
    const camOffset = new THREE.Vector3(0,10,15).applyMatrix4(playerCar.matrixWorld);
    camera.position.lerp(camOffset,0.1);
    camera.lookAt(playerCar.position);

    controls.update();
    renderer.render(scene,camera);
}
animate();

// --- Resize ---
window.addEventListener('resize',()=>{
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
