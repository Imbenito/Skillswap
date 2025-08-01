// Honeycomb Background Implementation
class HoneycombBackground {
    constructor() {
        this.canvas = document.getElementById('honeycombCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.hexagons = [];
        this.waves = [];
        this.isDarkMode = false;
        this.lastPulse = 0;
        this.pulseInterval = 5000 + Math.random() * 3000; // 5-8 seconds
        
        this.init();
    }

    init() {
        this.resizeCanvas();
        this.createHexagons();
        this.bindEvents();
        this.animate();
        
        // Start idle pulse
        this.startIdlePulse();
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createHexagons() {
        const hexSize = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hexagon-size'));
        const gap = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hexagon-gap'));
        const size = hexSize + gap;
        
        const cols = Math.ceil(this.canvas.width / (size * 1.5)) + 2;
        const rows = Math.ceil(this.canvas.height / (size * Math.sqrt(3))) + 2;

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const x = col * size * 1.5;
                const y = row * size * Math.sqrt(3) + (col % 2) * (size * Math.sqrt(3)) / 2;
                
                this.hexagons.push({
                    x: x,
                    y: y,
                    size: hexSize,
                    pulse: 0,
                    wave: 0,
                    opacity: 0.3 + Math.random() * 0.4,
                    hover: false,
                    clickTime: 0
                });
            }
        }
    }

    drawHexagon(x, y, size, pulse = 0, wave = 0, opacity = 1) {
        const points = [];
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI) / 3;
            const px = x + (size + pulse + wave) * Math.cos(angle);
            const py = y + (size + pulse + wave) * Math.sin(angle);
            points.push({ x: px, y: py });
        }

        // Draw fill
        this.ctx.beginPath();
        this.ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            this.ctx.lineTo(points[i].x, points[i].y);
        }
        this.ctx.closePath();

        // Create gradient fill
        const gradient = this.ctx.createRadialGradient(x, y, 0, x, y, size);
        if (this.isDarkMode) {
            gradient.addColorStop(0, `rgba(10, 10, 35, ${opacity * 0.8})`);
            gradient.addColorStop(1, `rgba(10, 10, 35, ${opacity * 0.3})`);
        } else {
            gradient.addColorStop(0, `rgba(255, 255, 255, ${opacity * 0.8})`);
            gradient.addColorStop(1, `rgba(255, 255, 255, ${opacity * 0.3})`);
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fill();

        // Draw border with gradient
        this.ctx.strokeStyle = this.createBorderGradient(x, y, size);
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
    }

    createBorderGradient(x, y, size) {
        const gradient = this.ctx.createLinearGradient(x - size, y - size, x + size, y + size);
        gradient.addColorStop(0, '#00d4ff');
        gradient.addColorStop(0.5, '#ff6b35');
        gradient.addColorStop(1, '#0a0a23');
        return gradient;
    }

    drawWave(x, y, radius, opacity) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.strokeStyle = `rgba(0, 212, 255, ${opacity})`;
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
    }

    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Update and draw hexagons
        this.hexagons.forEach(hex => {
            // Decay pulse and wave effects
            hex.pulse *= 0.95;
            hex.wave *= 0.9;
            
            // Update opacity based on hover
            const targetOpacity = hex.hover ? 0.8 : 0.3 + Math.random() * 0.4;
            hex.opacity += (targetOpacity - hex.opacity) * 0.1;

            this.drawHexagon(hex.x, hex.y, hex.size, hex.pulse, hex.wave, hex.opacity);
        });

        // Update and draw waves
        this.waves = this.waves.filter(wave => {
            wave.radius += wave.speed;
            wave.opacity *= 0.98;
            
            if (wave.opacity > 0.01) {
                this.drawWave(wave.x, wave.y, wave.radius, wave.opacity);
                return true;
            }
            return false;
        });

        // Idle pulse effect
        const now = Date.now();
        if (now - this.lastPulse > this.pulseInterval) {
            this.createIdlePulse();
            this.lastPulse = now;
            this.pulseInterval = 5000 + Math.random() * 3000;
        }

        requestAnimationFrame(() => this.animate());
    }

    createWave(x, y) {
        this.waves.push({
            x: x,
            y: y,
            radius: 0,
            speed: 3,
            opacity: 0.8
        });
    }

    createIdlePulse() {
        const randomHex = this.hexagons[Math.floor(Math.random() * this.hexagons.length)];
        randomHex.pulse = 10;
        this.createWave(randomHex.x, randomHex.y);
    }

    handleClick(x, y) {
        // Find closest hexagon
        let closestHex = null;
        let minDistance = Infinity;

        this.hexagons.forEach(hex => {
            const distance = Math.sqrt((x - hex.x) ** 2 + (y - hex.y) ** 2);
            if (distance < minDistance && distance < hex.size * 2) {
                minDistance = distance;
                closestHex = hex;
            }
        });

        if (closestHex) {
            // Ripple effect on clicked hexagon
            closestHex.pulse = 15;
            closestHex.clickTime = Date.now();
            
            // Create wave from click position
            this.createWave(x, y);
            
            // Global wave effect - affect nearby hexagons
            this.hexagons.forEach(hex => {
                const distance = Math.sqrt((x - hex.x) ** 2 + (y - hex.y) ** 2);
                if (distance < 200) {
                    const intensity = Math.max(0, 1 - distance / 200);
                    hex.wave = 8 * intensity;
                }
            });
        }
    }

    bindEvents() {
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            this.handleClick(x, y);
        });

        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            this.hexagons.forEach(hex => {
                const distance = Math.sqrt((x - hex.x) ** 2 + (y - hex.y) ** 2);
                hex.hover = distance < hex.size * 1.5;
            });
        });

        window.addEventListener('resize', () => {
            this.resizeCanvas();
            this.hexagons = [];
            this.createHexagons();
        });
    }

    startIdlePulse() {
        setInterval(() => {
            this.createIdlePulse();
        }, 5000 + Math.random() * 3000);
    }

    toggleDarkMode() {
        this.isDarkMode = !this.isDarkMode;
        document.documentElement.setAttribute('data-theme', this.isDarkMode ? 'dark' : 'light');
    }
}

// Mobile Menu Implementation
class MobileMenu {
    constructor() {
        this.menuToggle = document.getElementById('menuToggle');
        this.mobileMenu = document.getElementById('mobileMenu');
        this.isOpen = false;
        
        this.bindEvents();
    }

    bindEvents() {
        this.menuToggle.addEventListener('click', () => {
            this.toggle();
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (this.isOpen && !this.mobileMenu.contains(e.target) && !this.menuToggle.contains(e.target)) {
                this.close();
            }
        });
    }

    toggle() {
        this.isOpen = !this.isOpen;
        this.menuToggle.classList.toggle('active');
        this.mobileMenu.classList.toggle('active');
    }

    close() {
        this.isOpen = false;
        this.menuToggle.classList.remove('active');
        this.mobileMenu.classList.remove('active');
    }
}

// Dark Mode Toggle Implementation
class DarkModeToggle {
    constructor() {
        this.toggle = document.getElementById('darkModeToggle');
        this.honeycomb = null;
        
        this.bindEvents();
    }

    bindEvents() {
        this.toggle.addEventListener('click', () => {
            this.toggleDarkMode();
        });
    }

    toggleDarkMode() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
        
        if (this.honeycomb) {
            this.honeycomb.toggleDarkMode();
        }
    }

    setHoneycomb(honeycomb) {
        this.honeycomb = honeycomb;
    }
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Initialize honeycomb background
    const honeycomb = new HoneycombBackground();
    
    // Initialize mobile menu
    const mobileMenu = new MobileMenu();
    
    // Initialize dark mode toggle
    const darkModeToggle = new DarkModeToggle();
    darkModeToggle.setHoneycomb(honeycomb);
    
    // Add ripple effect to buttons
    document.querySelectorAll('.menu-toggle, .dark-mode-toggle, .menu-item').forEach(element => {
        element.addEventListener('click', (e) => {
            const ripple = document.createElement('div');
            ripple.className = 'ripple-effect';
            
            const rect = element.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.width = ripple.style.height = size + 'px';
            ripple.style.left = x + 'px';
            ripple.style.top = y + 'px';
            
            element.style.position = 'relative';
            element.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 800);
        });
    });
    
    console.log('SkillSwap Hero Section initialized successfully!');
}); 