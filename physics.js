// ==========================================
// A.G.R.A. (Anti-Gravity Research Array)
// Custom 2D Physics & Telemetry Engine
// ==========================================

// Vector 2D Helper Class
class Vector2D {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }
    set(x, y) {
        this.x = x;
        this.y = y;
        return this;
    }
    add(v) {
        this.x += v.x;
        this.y += v.y;
        return this;
    }
    sub(v) {
        this.x -= v.x;
        this.y -= v.y;
        return this;
    }
    mult(n) {
        this.x *= n;
        this.y *= n;
        return this;
    }
    div(n) {
        if (n !== 0) {
            this.x /= n;
            this.y /= n;
        }
        return this;
    }
    mag() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }
    magSq() {
        return this.x * this.x + this.y * this.y;
    }
    normalize() {
        const m = this.mag();
        if (m !== 0) this.div(m);
        return this;
    }
    dot(v) {
        return this.x * v.x + this.y * v.y;
    }
    dist(v) {
        return Math.sqrt((this.x - v.x) ** 2 + (this.y - v.y) ** 2);
    }
    copy() {
        return new Vector2D(this.x, this.y);
    }
}

// Rigid Body Representation
class PhysicsObject {
    constructor(id, x, y, shape, density, mass) {
        this.id = id;
        this.pos = new Vector2D(x, y);
        this.vel = new Vector2D(0, 0);
        this.acc = new Vector2D(0, 0);
        this.shape = shape; // 'circle', 'box', 'triangle', 'hexagon'
        this.density = density; // 'low', 'standard', 'heavy'
        this.mass = mass;
        
        // Define physical constants based on density
        this.restitution = density === 'low' ? 0.85 : (density === 'heavy' ? 0.4 : 0.65);
        this.friction = 0.15;
        this.dragCoeff = density === 'low' ? 0.08 : (density === 'heavy' ? 0.005 : 0.02);
        
        // Sizing
        this.radius = density === 'low' ? 28 : (density === 'heavy' ? 42 : 35);
        this.width = this.radius * 2;
        this.height = this.radius * 2;
        
        // Visual characteristics
        this.color = this.getRandomColor();
        this.trail = [];
        this.maxTrail = 18;
        
        // Telemetry tracking
        this.lastGravityForce = new Vector2D(0, 0);
        this.lastPropulsionForce = new Vector2D(0, 0);
        this.lastDragForce = new Vector2D(0, 0);
        this.lastNetForce = new Vector2D(0, 0);
    }

    getRandomColor() {
        const neonColors = {
            low: ['#00ffff', '#00ffaa', '#80ff00'],       // Light/Gas colors
            standard: ['#8a2be2', '#a82be2', '#00f0ff'],  // Standard plasma/energy
            heavy: ['#ff0055', '#ff5500', '#ff00aa']      // Heavy matter cores
        };
        const palette = neonColors[this.density];
        return palette[Math.floor(Math.random() * palette.length)];
    }

    update(dt, boundaryWidth, boundaryHeight) {
        // Log trails for motion blur rendering
        this.trail.push(this.pos.copy());
        if (this.trail.length > this.maxTrail) {
            this.trail.shift();
        }

        // Apply velocity & acceleration
        this.vel.add(this.acc.copy().mult(dt));
        this.pos.add(this.vel.copy().mult(dt));
        
        // Clear acceleration accumulator
        this.acc.set(0, 0);
    }

    applyForce(fx, fy) {
        // a = F / m
        this.acc.add(new Vector2D(fx, fy).div(this.mass));
    }

    draw(ctx, isSelected) {
        ctx.save();
        
        // Draw movement trail glow
        if (this.trail.length > 1) {
            for (let i = 0; i < this.trail.length - 1; i++) {
                const alpha = (i / this.trail.length) * 0.15;
                ctx.strokeStyle = this.color;
                ctx.globalAlpha = alpha;
                ctx.lineWidth = this.radius * (i / this.trail.length);
                ctx.beginPath();
                ctx.moveTo(this.trail[i].x, this.trail[i].y);
                ctx.lineTo(this.trail[i+1].x, this.trail[i+1].y);
                ctx.stroke();
            }
        }
        
        ctx.globalAlpha = 1.0;
        
        // Outer glow on the main shape
        ctx.shadowColor = this.color;
        ctx.shadowBlur = isSelected ? 20 : 8;
        
        ctx.fillStyle = isSelected ? '#ffffff' : this.color;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = isSelected ? 3 : 2.5;

        // Draw shape geometries
        ctx.beginPath();
        if (this.shape === 'circle') {
            ctx.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            // Draw an internal rotation indicator
            ctx.strokeStyle = '#08090c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.pos.x, this.pos.y);
            ctx.lineTo(this.pos.x + this.radius * 0.7, this.pos.y);
            ctx.stroke();
        } else if (this.shape === 'box') {
            const x = this.pos.x - this.width / 2;
            const y = this.pos.y - this.height / 2;
            ctx.fillRect(x, y, this.width, this.height);
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#08090c';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 4, y + 4, this.width - 8, this.height - 8);
        } else if (this.shape === 'triangle') {
            const p1x = this.pos.x;
            const p1y = this.pos.y - this.radius;
            const p2x = this.pos.x - this.radius;
            const p2y = this.pos.y + this.radius * 0.8;
            const p3x = this.pos.x + this.radius;
            const p3y = this.pos.y + this.radius * 0.8;
            ctx.moveTo(p1x, p1y);
            ctx.lineTo(p2x, p2y);
            ctx.lineTo(p3x, p3y);
            ctx.closePath();
            ctx.fill();
        } else if (this.shape === 'hexagon') {
            for (let i = 0; i < 6; i++) {
                const angle = (i * Math.PI) / 3;
                const hx = this.pos.x + this.radius * Math.cos(angle);
                const hy = this.pos.y + this.radius * Math.sin(angle);
                if (i === 0) ctx.moveTo(hx, hy);
                else ctx.lineTo(hx, hy);
            }
            ctx.closePath();
            ctx.fill();
        }

        // Draw selection frame border
        if (isSelected) {
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(this.pos.x, this.pos.y, this.radius + 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        ctx.restore();
    }
}

// Localized Anti-Gravity Field Sphere
class AntiGravField {
    constructor(x, y, radius = 140) {
        this.pos = new Vector2D(x, y);
        this.radius = radius;
        this.power = 100; // Percentage dampening
        this.angleOffset = 0;
    }

    contains(px, py) {
        return this.pos.dist(new Vector2D(px, py)) < this.radius;
    }

    draw(ctx, width, height) {
        this.angleOffset += 0.005;
        
        ctx.save();
        
        // Field Glow Fill
        const gradient = ctx.createRadialGradient(
            this.pos.x, this.pos.y, this.radius * 0.2,
            this.pos.x, this.pos.y, this.radius
        );
        gradient.addColorStop(0, 'rgba(0, 240, 255, 0.05)');
        gradient.addColorStop(0.6, 'rgba(0, 240, 255, 0.02)');
        gradient.addColorStop(1, 'rgba(0, 240, 255, 0.12)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Concentric rotating rings to look premium
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 12]);
        
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 12;
        
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.radius, this.angleOffset, this.angleOffset + Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 0, 85, 0.2)';
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.radius - 8, -this.angleOffset * 1.5, -this.angleOffset * 1.5 + Math.PI * 2);
        ctx.stroke();
        
        // Field Center Core
        ctx.fillStyle = 'rgba(0, 240, 255, 0.6)';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

// App Core State
const canvas = document.getElementById('physics-canvas');
const ctx = canvas.getContext('2d');
let objects = [];
let nextId = 1;
let selectedObject = null;
let gravityField = null;

// Control Hookups
const gravitySlider = document.getElementById('gravity-slider');
const fieldSlider = document.getElementById('field-power-slider');
const liftSlider = document.getElementById('lift-slider');
const densitySelect = document.getElementById('density-select');
const btnPause = document.getElementById('btn-pause');

// Display Settings
const toggleVectors = document.getElementById('toggle-vectors');
const toggleGrid = document.getElementById('toggle-grid');
const toggleAudio = document.getElementById('toggle-audio');

// Simulation Loop Variables
let isRunning = true;
let lastTime = 0;
const targetFPS = 60;
const frameDelay = 1000 / targetFPS;
let orbitMode = false;

// Audio Context Setup
let audioCtx = null;
function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playCollisionSound(intensity, mass) {
    if (!toggleAudio.checked) return;
    initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        // Map pitch: Heavy objects create deep bass thuds; lighter creates high chime pitch
        const baseFreq = Math.max(70, 360 - mass * 9); 
        const freq = baseFreq + Math.min(500, intensity * 1.5);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.7, audioCtx.currentTime + 0.12);

        // Volume dependent on velocity and mass
        const vol = Math.min(0.25, (intensity / 1200) * (mass / 10));
        gain.gain.setValueAtTime(vol, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);

        osc.start();
        osc.stop(audioCtx.currentTime + 0.12);
    } catch (e) {
        console.error(e);
    }
}

// Telemetry Real-time Chart
const chartCanvas = document.getElementById('telemetry-chart');
const chartCtx = chartCanvas.getContext('2d');
let telemetryHistory = [];
const maxHistoryLength = 80;

function updateTelemetryChart() {
    const w = chartCanvas.width = chartCanvas.parentElement.clientWidth;
    const h = chartCanvas.height = 100;
    
    chartCtx.fillStyle = 'rgba(8, 9, 12, 0.7)';
    chartCtx.fillRect(0, 0, w, h);
    
    // Grid Lines
    chartCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    chartCtx.lineWidth = 1;
    for (let x = 0; x < w; x += w / 8) {
        chartCtx.beginPath();
        chartCtx.moveTo(x, 0);
        chartCtx.lineTo(x, h);
        chartCtx.stroke();
    }
    for (let y = 0; y < h; y += h / 4) {
        chartCtx.beginPath();
        chartCtx.moveTo(0, y);
        chartCtx.lineTo(w, y);
        chartCtx.stroke();
    }
    
    if (telemetryHistory.length < 2) return;
    
    // Find Max Scale dynamically
    let maxF = 1;
    let maxA = 1;
    for (let pt of telemetryHistory) {
        if (pt.force > maxF) maxF = pt.force;
        if (pt.accel > maxA) maxA = pt.accel;
    }
    
    // Render Force (Green) & Accel (Magenta)
    const drawLine = (propName, color, maxVal) => {
        chartCtx.strokeStyle = color;
        chartCtx.lineWidth = 1.8;
        chartCtx.beginPath();
        for (let i = 0; i < telemetryHistory.length; i++) {
            const x = (i / (maxHistoryLength - 1)) * w;
            const y = h - (telemetryHistory[i][propName] / maxVal) * (h - 10) - 5;
            if (i === 0) chartCtx.moveTo(x, y);
            else chartCtx.lineTo(x, y);
        }
        chartCtx.stroke();
    };

    drawLine('force', '#39ff14', maxF);
    drawLine('accel', '#ff0055', maxA);
}

// Draggable Interactivity States
let isDraggingField = false;
let draggedObject = null;
let dragOffset = new Vector2D();
let mousePos = new Vector2D();
let lastMousePos = new Vector2D();
let mouseVel = new Vector2D();

// Setup Canvas Sizing
function resizeCanvas() {
    const parent = canvas.parentElement;
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Initialize localized field
gravityField = new AntiGravField(canvas.width / 2, canvas.height / 2 + 50, 150);

// Spawning Utility
function spawnShape(shapeType, customX = null, customY = null) {
    const densityVal = densitySelect.value;
    // Map mass
    let mass = 10;
    if (densityVal === 'low') mass = 3;
    else if (densityVal === 'heavy') mass = 30;
    
    const rx = customX !== null ? customX : Math.random() * (canvas.width - 150) + 75;
    const ry = customY !== null ? customY : Math.random() * 200 + 100;
    
    const obj = new PhysicsObject(nextId++, rx, ry, shapeType, densityVal, mass);
    objects.push(obj);
    selectedObject = obj; // Automatically select
    
    // Reset Telemetry Curve
    telemetryHistory = [];
    
    document.getElementById('matter-count').innerText = objects.length;
}

// Clear Entire Chamber
function clearSimulation() {
    objects = [];
    selectedObject = null;
    telemetryHistory = [];
    document.getElementById('matter-count').innerText = 0;
}

// Presets Loading
function loadPreset(presetName) {
    clearSimulation();
    orbitMode = false;
    
    if (presetName === 'standard') {
        gravitySlider.value = 9.8;
        fieldSlider.value = 100;
        liftSlider.value = 0;
        
        gravityField.pos.set(canvas.width / 2, canvas.height / 2 + 50);
        gravityField.radius = 150;
        gravityField.power = 100;
        
        // Spawn 3 standard objects
        densitySelect.value = 'standard';
        spawnShape('circle', canvas.width / 2 - 120, 150);
        spawnShape('box', canvas.width / 2, 120);
        spawnShape('hexagon', canvas.width / 2 + 120, 170);
    } 
    else if (presetName === 'zerog') {
        gravitySlider.value = 0;
        fieldSlider.value = 0;
        liftSlider.value = 0;
        
        densitySelect.value = 'standard';
        spawnShape('circle', canvas.width / 3, canvas.height / 2);
        selectedObject.vel.set(2.5, -1.8);
        
        spawnShape('triangle', (canvas.width * 2) / 3, canvas.height / 2);
        selectedObject.vel.set(-2.0, 2.2);
    } 
    else if (presetName === 'antigrav') {
        gravitySlider.value = 9.8;
        fieldSlider.value = 200; // Inverted gravity in field
        liftSlider.value = 0;
        
        gravityField.pos.set(canvas.width / 2, canvas.height / 2 + 70);
        gravityField.radius = 160;
        
        densitySelect.value = 'low';
        spawnShape('circle', canvas.width / 2, canvas.height / 2 + 70);
        
        densitySelect.value = 'standard';
        spawnShape('box', canvas.width / 2 - 60, canvas.height / 2 + 80);
    } 
    else if (presetName === 'orbit') {
        gravitySlider.value = 0;
        fieldSlider.value = 100;
        liftSlider.value = 0;
        orbitMode = true; // Engage special centering pull force
        
        gravityField.pos.set(canvas.width / 2, canvas.height / 2);
        gravityField.radius = 180;
        
        densitySelect.value = 'standard';
        spawnShape('circle', canvas.width / 2, canvas.height / 2 - 120);
        selectedObject.vel.set(4.5, 0); // Horizontal tangent velocity
        
        spawnShape('hexagon', canvas.width / 2, canvas.height / 2 + 120);
        selectedObject.vel.set(-4.5, 0);
    }
    
    // Sync slider layouts
    updateSliderReadouts();
}

function updateSliderReadouts() {
    document.getElementById('gravity-value').innerText = `${parseFloat(gravitySlider.value).toFixed(1)} m/s²`;
    document.getElementById('field-power-value').innerText = `${fieldSlider.value}%`;
    document.getElementById('lift-value').innerText = `${parseFloat(liftSlider.value).toFixed(1)} m/s²`;
    
    // Sync values with physics constants
    gravityField.power = parseFloat(fieldSlider.value);
    
    const isEngaged = gravityField.power !== 100 || parseFloat(gravitySlider.value) < 0;
    document.getElementById('field-dampening-hud').innerText = 
        `FIELD IMPACT: ${gravityField.power}% ${gravityField.power > 100 ? 'INVERTED' : 'DAMPENED'}`;
}

// Sliders listener triggers
gravitySlider.addEventListener('input', updateSliderReadouts);
fieldSlider.addEventListener('input', updateSliderReadouts);
liftSlider.addEventListener('input', updateSliderReadouts);

// Pause Logic
btnPause.addEventListener('click', () => {
    isRunning = !isRunning;
    btnPause.innerText = isRunning ? "Pause" : "Resume";
    btnPause.className = isRunning ? "btn btn-primary" : "btn btn-active-state";
    document.getElementById('sys-status').innerText = isRunning ? "ONLINE" : "STANDBY";
    document.getElementById('sys-status').className = isRunning ? "status-value active" : "status-value";
});

// Canvas Mouse Coordinates Extractor
function getMouseCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return new Vector2D(e.clientX - rect.left, e.clientY - rect.top);
}

// Mouse Interactivity Hookups
canvas.addEventListener('mousedown', (e) => {
    initAudio();
    const mouse = getMouseCoords(e);
    
    if (e.button === 2) {
        // Right click relocates or drags field bubble
        e.preventDefault();
        gravityField.pos.set(mouse.x, mouse.y);
        isDraggingField = true;
        return;
    }
    
    // Left click drags objects or relocates field if clicking close to the center
    const distToField = mouse.dist(gravityField.pos);
    if (distToField < 20) {
        isDraggingField = true;
        return;
    }
    
    // Check if clicking on any object
    let clickedObj = null;
    for (let obj of objects) {
        if (mouse.dist(obj.pos) < obj.radius) {
            clickedObj = obj;
            break;
        }
    }
    
    if (clickedObj) {
        draggedObject = clickedObj;
        selectedObject = clickedObj;
        dragOffset = mouse.copy().sub(clickedObj.pos);
        draggedObject.vel.set(0, 0); // Reset velocity during drag
    } else {
        // Left click empty space: spawn shape
        spawnShape('circle', mouse.x, mouse.y);
    }
});

canvas.addEventListener('mousemove', (e) => {
    const mouse = getMouseCoords(e);
    mousePos.set(mouse.x, mouse.y);
    
    // Calculate mouse velocity for throwing objects
    mouseVel = mousePos.copy().sub(lastMousePos);
    lastMousePos.set(mousePos.x, mousePos.y);
    
    if (isDraggingField) {
        gravityField.pos.set(mousePos.x, mousePos.y);
    } else if (draggedObject) {
        draggedObject.pos.set(mousePos.x - dragOffset.x, mousePos.y - dragOffset.y);
        draggedObject.vel.set(mouseVel.x * 0.8, mouseVel.y * 0.8); // Retain dynamic motion
    }
});

window.addEventListener('mouseup', () => {
    isDraggingField = false;
    if (draggedObject) {
        // Let go and throw the object
        draggedObject.vel.set(mouseVel.x * 1.2, mouseVel.y * 1.2);
        draggedObject = null;
    }
});

canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
});

// Collision physics between two rigid body objects
function resolveObjectCollisions() {
    for (let i = 0; i < objects.length; i++) {
        for (let j = i + 1; j < objects.length; j++) {
            const o1 = objects[i];
            const o2 = objects[j];
            
            const dist = o1.pos.dist(o2.pos);
            const minDist = o1.radius + o2.radius;
            
            if (dist < minDist) {
                // Determine Normal collision vector
                const normal = o2.pos.copy().sub(o1.pos).normalize();
                const overlap = minDist - dist;
                
                // Position Correction (prevent overlap sinking)
                const totalMass = o1.mass + o2.mass;
                const correction1 = normal.copy().mult(overlap * (o2.mass / totalMass));
                const correction2 = normal.copy().mult(overlap * (o1.mass / totalMass));
                
                if (o1 !== draggedObject) o1.pos.sub(correction1);
                if (o2 !== draggedObject) o2.pos.add(correction2);
                
                // Relative velocity along normal
                const relativeVel = o2.vel.copy().sub(o1.vel);
                const velAlongNormal = relativeVel.dot(normal);
                
                if (velAlongNormal < 0) {
                    const e = Math.min(o1.restitution, o2.restitution);
                    const impulseScalar = -(1 + e) * velAlongNormal / (1/o1.mass + 1/o2.mass);
                    
                    const impulseVector = normal.copy().mult(impulseScalar);
                    
                    if (o1 !== draggedObject) o1.vel.sub(impulseVector.copy().div(o1.mass));
                    if (o2 !== draggedObject) o2.vel.add(impulseVector.copy().div(o2.mass));
                    
                    // Collision Sound synth trigger
                    const collisionIntensity = Math.abs(velAlongNormal) * 60;
                    if (collisionIntensity > 5) {
                        playCollisionSound(collisionIntensity, Math.max(o1.mass, o2.mass));
                    }
                }
            }
        }
    }
}

// Collision physics with wall boundaries (floor, ceiling, left, right walls)
function resolveBoundaryCollisions(obj) {
    const w = canvas.width;
    const h = canvas.height;
    let collided = false;
    let collisionVelocity = 0;
    
    // Left boundary
    if (obj.pos.x - obj.radius < 0) {
        obj.pos.x = obj.radius;
        collisionVelocity = Math.abs(obj.vel.x);
        obj.vel.x = -obj.vel.x * obj.restitution;
        collided = true;
    }
    // Right boundary
    else if (obj.pos.x + obj.radius > w) {
        obj.pos.x = w - obj.radius;
        collisionVelocity = Math.abs(obj.vel.x);
        obj.vel.x = -obj.vel.x * obj.restitution;
        collided = true;
    }
    
    // Ceiling boundary
    if (obj.pos.y - obj.radius < 0) {
        obj.pos.y = obj.radius;
        collisionVelocity = Math.abs(obj.vel.y);
        obj.vel.y = -obj.vel.y * obj.restitution;
        collided = true;
    }
    // Floor boundary
    else if (obj.pos.y + obj.radius > h) {
        obj.pos.y = h - obj.radius;
        collisionVelocity = Math.abs(obj.vel.y);
        obj.vel.y = -obj.vel.y * obj.restitution;
        collided = true;
    }
    
    if (collided && collisionVelocity > 0.5) {
        playCollisionSound(collisionVelocity * 60, obj.mass);
    }
}

// Dynamic Gravity Lens Vector Grid background
function drawVectorGrid() {
    if (!toggleGrid.checked) return;
    
    const spacing = 36;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
    ctx.lineWidth = 0.8;
    
    const fieldPos = gravityField.pos;
    const fieldRadius = gravityField.radius;
    const powerScale = gravityField.power / 100;
    
    // Run vertical lines
    for (let x = spacing; x < canvas.width; x += spacing) {
        ctx.beginPath();
        for (let y = 0; y <= canvas.height; y += 15) {
            let drawX = x;
            let drawY = y;
            
            // Apply warp lensing to points inside field
            const dx = x - fieldPos.x;
            const dy = y - fieldPos.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist < fieldRadius) {
                const strength = (1.0 - dist / fieldRadius);
                // Expand grid outward if gravity is inverted, inward if gravity is zeroed
                const factor = 1.0 + 0.14 * strength * powerScale;
                drawX = fieldPos.x + dx * factor;
                drawY = fieldPos.y + dy * factor;
            }
            
            if (y === 0) ctx.moveTo(drawX, drawY);
            else ctx.lineTo(drawX, drawY);
        }
        ctx.stroke();
    }
    
    // Run horizontal lines
    for (let y = spacing; y < canvas.height; y += spacing) {
        ctx.beginPath();
        for (let x = 0; x <= canvas.width; x += 15) {
            let drawX = x;
            let drawY = y;
            
            const dx = x - fieldPos.x;
            const dy = y - fieldPos.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist < fieldRadius) {
                const strength = (1.0 - dist / fieldRadius);
                const factor = 1.0 + 0.14 * strength * powerScale;
                drawX = fieldPos.x + dx * factor;
                drawY = fieldPos.y + dy * factor;
            }
            
            if (x === 0) ctx.moveTo(drawX, drawY);
            else ctx.lineTo(drawX, drawY);
        }
        ctx.stroke();
    }
}

// Vector arrows directly drawn overlaying objects
function drawObjectVectorOverlays(obj) {
    if (!toggleVectors.checked) return;
    
    const drawArrow = (from, vector, color, scale = 5) => {
        const arrowMag = vector.mag();
        if (arrowMag < 0.1) return;
        
        const toX = from.x + vector.x * scale;
        const toY = from.y + vector.y * scale;
        
        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
        
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(toX, toY);
        ctx.stroke();
        
        // Draw small arrowhead
        const angle = Math.atan2(toY - from.y, toX - from.x);
        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - 8 * Math.cos(angle - Math.PI / 6), toY - 8 * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(toX - 8 * Math.cos(angle + Math.PI / 6), toY - 8 * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    };

    // Gravity: Magenta
    drawArrow(obj.pos, obj.lastGravityForce, '#ff0055', 0.25 / obj.mass);
    // Anti-gravity field influence: Cyan (drawn relative to gravity reduction)
    if (gravityField.contains(obj.pos.x, obj.pos.y) && gravityField.power > 0) {
        const reduction = obj.lastGravityForce.copy().mult(gravityField.power / 100);
        drawArrow(obj.pos, reduction.mult(-1), '#00f0ff', 0.25 / obj.mass);
    }
    // Propulsion Lift: Amber
    drawArrow(obj.pos, obj.lastPropulsionForce, '#ffaa00', 0.25 / obj.mass);
    // Net Velocity Vector: Green
    drawArrow(obj.pos, obj.vel, '#39ff14', 6);
}

// Real-time HUD UI Telemetry Update
function updateHUD() {
    if (selectedObject) {
        // Calculate dynamic properties
        const mass = selectedObject.mass;
        const accelMag = selectedObject.acc.mag();
        const forceMag = mass * accelMag;
        const velocityMag = selectedObject.vel.mag();
        
        // Sync DOM elements
        document.getElementById('telemetry-accel').innerText = `${accelMag.toFixed(2)} m/s²`;
        document.getElementById('telemetry-force').innerText = `${forceMag.toFixed(2)} N`;
        document.getElementById('telemetry-velocity').innerText = `${velocityMag.toFixed(2)} m/s`;
        document.getElementById('telemetry-mass').innerText = `${mass.toFixed(1)} kg`;
        
        // Entity Details Header Card
        const typeLabel = selectedObject.shape.toUpperCase();
        const densityLabel = selectedObject.density.toUpperCase();
        document.getElementById('selected-object-container').innerHTML = `
            <div class="selected-object-card" style="border-color: ${selectedObject.color}">
                <div class="object-avatar" style="background-color: ${selectedObject.color}">
                    ${typeLabel.substring(0,1)}
                </div>
                <div class="object-desc">
                    <span class="object-type" style="color: ${selectedObject.color}">${typeLabel} (${densityLabel})</span>
                    <span class="object-mass">Mass: ${mass} kg | Restitution: ${selectedObject.restitution}</span>
                </div>
            </div>
        `;
        
        // Telemetry Queue
        if (isRunning) {
            telemetryHistory.push({
                force: forceMag,
                accel: accelMag
            });
            if (telemetryHistory.length > maxHistoryLength) {
                telemetryHistory.shift();
            }
        }
    } else {
        document.getElementById('telemetry-accel').innerText = `0.00 m/s²`;
        document.getElementById('telemetry-force').innerText = `0.00 N`;
        document.getElementById('telemetry-velocity').innerText = `0.00 m/s`;
        document.getElementById('telemetry-mass').innerText = `0.00 kg`;
        document.getElementById('selected-object-container').innerHTML = `
            <div class="selected-object-card">
                <div class="object-avatar">Ø</div>
                <div class="object-desc">
                    <span class="object-type">No Entity Selected</span>
                    <span class="object-mass">Click an object to inspect</span>
                </div>
            </div>
        `;
        telemetryHistory = [];
    }
    
    updateTelemetryChart();
}

// Master Physics Engine Loop
function simulationLoop(timestamp) {
    if (lastTime === 0) lastTime = timestamp;
    const elapsed = timestamp - lastTime;
    
    if (elapsed >= frameDelay) {
        lastTime = timestamp;
        
        // 1. Clear viewport
        ctx.fillStyle = '#08090c';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 2. Draw active grids
        drawVectorGrid();
        
        // 3. Draw localized anti-gravity field bubble
        gravityField.draw(ctx, canvas.width, canvas.height);
        
        // 4. Update simulation states if active
        if (isRunning) {
            const dt = 0.25; // Simulation delta multiplier
            const globalG = parseFloat(gravitySlider.value);
            const globalPropulsion = parseFloat(liftSlider.value);
            
            for (let obj of objects) {
                if (obj === draggedObject) {
                    // Retain simple acceleration logging during mouse dragging
                    obj.lastGravityForce.set(0, 0);
                    obj.lastPropulsionForce.set(0, 0);
                    obj.lastNetForce.set(0, 0);
                    continue;
                }
                
                // Determine environmental gravity vector
                let localG = new Vector2D(0, globalG);
                
                // Check localized field dampening
                const insideField = gravityField.contains(obj.pos.x, obj.pos.y);
                if (insideField) {
                    // Dampen or invert acceleration
                    const dampFactor = 1.0 - (gravityField.power / 100);
                    localG.mult(dampFactor);
                }
                
                // Calculate Gravity Force: F = m * g
                const gravityForce = localG.copy().mult(obj.mass);
                obj.lastGravityForce.set(gravityForce.x, gravityForce.y);
                obj.applyForce(gravityForce.x, gravityForce.y);
                
                // Special Presets Orbit Mode logic (pulling inward)
                if (orbitMode && insideField) {
                    const toCenter = gravityField.pos.copy().sub(obj.pos);
                    const distToCenter = toCenter.mag();
                    if (distToCenter > 10) {
                        const pullStrength = 18.0 * (obj.mass / distToCenter);
                        const orbitForce = toCenter.normalize().mult(pullStrength);
                        obj.applyForce(orbitForce.x, orbitForce.y);
                    }
                }
                
                // Calculate upward anti-gravity propulsion lift force
                // Propulsion acts upwards (towards y=0), opposite to positive y gravity
                const propulsionForce = new Vector2D(0, -globalPropulsion * obj.mass);
                obj.lastPropulsionForce.set(propulsionForce.x, propulsionForce.y);
                obj.applyForce(propulsionForce.x, propulsionForce.y);
                
                // Calculate atmospheric drag friction (reverses relative movement)
                const dragMag = obj.vel.mag();
                if (dragMag > 0.01) {
                    // F_drag = - c_drag * v
                    const dragForce = obj.vel.copy().mult(-obj.dragCoeff * dragMag);
                    obj.lastDragForce.set(dragForce.x, dragForce.y);
                    obj.applyForce(dragForce.x, dragForce.y);
                } else {
                    obj.lastDragForce.set(0, 0);
                }
                
                // Perform Physics Integration
                obj.update(dt, canvas.width, canvas.height);
                
                // Boundary check
                resolveBoundaryCollisions(obj);
            }
            
            // Resolve object-to-object elastic collisions
            resolveObjectCollisions();
        }
        
        // 5. Draw active matter components & HUD vector lines
        for (let obj of objects) {
            obj.draw(ctx, obj === selectedObject);
            drawObjectVectorOverlays(obj);
        }
        
        // 6. Update readout charts
        updateHUD();
    }
    
    // Loop
    requestAnimationFrame(simulationLoop);
}

// Start simulation on load
loadPreset('standard');
requestAnimationFrame(simulationLoop);
