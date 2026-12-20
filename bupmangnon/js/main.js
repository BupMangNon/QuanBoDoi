
const canvas = document.getElementById("battle");
const ctx = canvas.getContext("2d");

let width, height;

function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

// TẢI ẢNH
function loadImage(src) {
    const img = new Image();
    img.src = src;
    return img;
}

const characters = [
    { name: "songoku", image: loadImage("images/songoku.jpg"), color: "#00aaff" },
    { name: "Naruto", image: loadImage("images/naruto.jpg"), color: "#ff8800" },
    { name: "Luffy", image: loadImage("images/luffy.jpg"), color: "#ff3333" },
    { name: "Vegeta", image: loadImage("images/songoku.jpg"), color: "#9933ff" },
    { name: "Sasuke", image: loadImage("images/naruto.jpg"), color: "#6633ff" },
    { name: "Zoro", image: loadImage("images/luffy.jpg"), color: "#33cc66" }
];

// KHỞI TẠO NHÂN VẬT
const fighters = characters.map((character, index) => ({
    ...character,
    x: 150 + index * 200,
    y: 150 + index * 100,
    vx: Math.random() * 5 - 2.5,
    vy: Math.random() * 5 - 2.5,
    size: 110,
    radius: 35,
    cooldown: Math.random() * 100
}));

const projectiles = [];
const particles = [];

// HIỆU ỨNG NỔ
function explosion(x, y, color) {
    for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 7;

        particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 30 + Math.random() * 15,
            color,
            size: 2 + Math.random() * 5
        });
    }
}

// BẮN CHƯỞNG
function attack(fighter, target) {
    if (fighter.cooldown > 0) return;

    const dx = target.x - fighter.x;
    const dy = target.y - fighter.y;
    const angle = Math.atan2(dy, dx);

    projectiles.push({
        x: fighter.x,
        y: fighter.y,
        vx: Math.cos(angle) * 9,
        vy: Math.sin(angle) * 9,
        owner: fighter,
        radius: 12,
        life: 120,
        color: fighter.color
    });

    fighter.cooldown = 80 + Math.random() * 60;
}

// VA CHẠM NHÂN VẬT
function collide(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);

    const minDistance = a.radius + b.radius;

    if (distance >= minDistance || distance === 0) return;

    const nx = dx / distance;
    const ny = dy / distance;

    const overlap = minDistance - distance;

    a.x -= nx * overlap / 2;
    a.y -= ny * overlap / 2;

    b.x += nx * overlap / 2;
    b.y += ny * overlap / 2;

    const relative =
        (b.vx - a.vx) * nx +
        (b.vy - a.vy) * ny;

    if (relative < 0) {
        const impulse = -relative * 1.5;

        a.vx -= impulse * nx;
        a.vy -= impulse * ny;

        b.vx += impulse * nx;
        b.vy += impulse * ny;

        explosion(
            (a.x + b.x) / 2,
            (a.y + b.y) / 2,
            "#ffffff",
            playHurt()
        );
    }
}

// CẬP NHẬT NHÂN VẬT
function updateFighters() {
    fighters.forEach(f => {
        f.x += f.vx;
        f.y += f.vy;

        f.cooldown--;

        if (f.x < f.radius) {
            f.x = f.radius;
            f.vx = Math.abs(f.vx);
        }

        if (f.x > width - f.radius) {
            f.x = width - f.radius;
            f.vx = -Math.abs(f.vx);
        }

        if (f.y < f.radius) {
            f.y = f.radius;
            f.vy = Math.abs(f.vy);
        }

        if (f.y > height - f.radius) {
            f.y = height - f.radius;
            f.vy = -Math.abs(f.vy);
        }

        // Di chuyển ngẫu nhiên
        if (Math.random() < 0.025) {
            f.vx += Math.random() * 4 - 2;
            f.vy += Math.random() * 4 - 2;
        }

        // Giới hạn tốc độ
        const speed = Math.hypot(f.vx, f.vy);

        if (speed > 6) {
            f.vx = f.vx / speed * 6;
            f.vy = f.vy / speed * 6;
        }
    });

    // Va chạm giữa các nhân vật
    for (let i = 0; i < fighters.length; i++) {
        for (let j = i + 1; j < fighters.length; j++) {
            collide(fighters[i], fighters[j]);
        }
    }

    // Tự động tìm đối thủ và tấn công
    fighters.forEach(f => {
        if (f.cooldown > 0) return;

        const targets = fighters.filter(t => t !== f);

        targets.sort((a, b) =>
            Math.hypot(a.x - f.x, a.y - f.y) -
            Math.hypot(b.x - f.x, b.y - f.y)
        );

        if (targets[0]) {
            attack(f, targets[0]);
        }
    });
}

// CẬP NHẬT ĐẠN
function updateProjectiles() {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];

        p.x += p.vx;
        p.y += p.vy;
        p.life--;

        const target = fighters.find(f =>
            f !== p.owner &&
            Math.hypot(f.x - p.x, f.y - p.y)
                < f.radius + p.radius
        );

        if (target) {
            explosion(p.x, p.y, p.color);
             playHurt();

            target.vx += p.vx * 0.7;
            target.vy += p.vy * 0.7;

            projectiles.splice(i, 1);
            continue;
        }

        if (
            p.life <= 0 ||
            p.x < -50 || p.x > width + 50 ||
            p.y < -50 || p.y > height + 50
        ) {
            projectiles.splice(i, 1);
        }
    }
}

// VẼ NHÂN VẬT
function drawFighters() {
    fighters.forEach(f => {
        if (!f.image.complete || !f.image.naturalWidth) return;

        ctx.save();

        ctx.translate(f.x, f.y);
        ctx.rotate(f.vx * 0.04);

        if (f.vx < 0) {
            ctx.scale(-1, 1);
        }

        ctx.drawImage(
            f.image,
            -f.size / 2,
            -f.size / 2,
            f.size,
            f.size
        );

        ctx.restore();
    });
}

// VẼ CHƯỞNG
function drawProjectiles() {
    projectiles.forEach(p => {
        ctx.save();

        ctx.shadowBlur = 25;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    });
}

// VẼ HẠT NĂNG LƯỢNG
function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;

        p.vx *= 0.96;
        p.vy *= 0.96;

        p.life--;

        ctx.globalAlpha = Math.max(0, p.life / 45);
        ctx.fillStyle = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }

    ctx.globalAlpha = 1;
}

// VÒNG LẶP
function gameLoop() {
    ctx.clearRect(0, 0, width, height);

    updateFighters();
    updateProjectiles();
    updateParticles();

    drawProjectiles();
    drawFighters();

    requestAnimationFrame(gameLoop);
}

gameLoop();


const bgMusic = new Audio("sounds/nhacnen22.mp3");

bgMusic.loop = true;
bgMusic.volume = 0.25;

const hurtSounds = [
    new Audio("sounds/bonk1.mp3"),
    new Audio("sounds/bonk2.mp3"),
    new Audio("sounds/bonk3.mp3")
];

hurtSounds.forEach(sound => {
    sound.volume = 0.65;
});

function playHurt() {
    const original = hurtSounds[
        Math.floor(Math.random() * hurtSounds.length)
    ];

    const sound = original.cloneNode();
    sound.volume = 0.65;
    sound.play().catch(() => {});
}

const enterScreen = document.getElementById("enter-screen");
const enterButton = document.getElementById("enter-button");

enterButton.addEventListener("click", () => {

    bgMusic.play().catch(error => {
        console.log("Không thể phát nhạc:", error);
    });
    enterScreen.style.display = "none";

});
