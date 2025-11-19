// SMB Problems & Solutions - Load from JSON
let scenarios = [];

// Load scenarios from JSON
async function loadScenarios(lang = 'en') {
    try {
        const response = await fetch(`scenarios_${lang.toLowerCase()}.json`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        scenarios = await response.json();
        console.log(`✅ Scenarios loaded successfully for ${lang}:`, scenarios.length);
        scenariosLoaded = true;
        return true;
    } catch (error) {
        console.error(`❌ Error loading scenarios for ${lang}:`, error);
        // Simple fallback if JSON fails
        scenarios = [{
            id: "fallback",
            title: "Error loading",
            challenge: `Cannot load scenarios_${lang}.json. Please check console for errors.`,
            analysis: ["Error loading data..."],
            solutions: {
                dev: ["Error"],
                ai: ["Error"],
                cloud: ["Error"]
            },
            results: ["Error loading scenarios"]
        }];
        scenariosLoaded = true;
        return false;
    }
}

let currentScenario = 0;
let isRunning = false;
let scenariosLoaded = false;

// Utility functions
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function addLog(service, text, type = 'info') {
    const output = document.getElementById(`output-${service}`);
    const line = document.createElement('div');
    line.className = `log-line ${type}`;
    line.textContent = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
}

function updateProgress(service, percent) {
    const progress = document.getElementById(`progress-${service}`);
    progress.style.width = `${percent}%`;
}

function updateStatus(service, status, className = '') {
    const statusEl = document.getElementById(`status-${service}`);
    statusEl.textContent = status;
    statusEl.className = `service-status ${className}`;
}

function scrollToDemo() {
    document.getElementById('demo').scrollIntoView({ behavior: 'smooth' });
}

function updateScenarioDisplay() {
    const scenario = scenarios[currentScenario];
    const problemText = document.getElementById('problem-text');
    const problemHint = document.getElementById('problem-hint');

    // Update problem text
    problemText.textContent = scenario.challenge;
    problemText.classList.add('active');

    // Update hint
    problemHint.textContent = `💡 Scenario ${currentScenario + 1} of ${scenarios.length} - ${scenario.title}`;

    // Update indicators
    const indicators = document.querySelectorAll('.indicator');
    indicators.forEach((indicator, index) => {
        if (index === currentScenario) {
            indicator.classList.add('active');
        } else {
            indicator.classList.remove('active');
        }
    });
}

// Journey Map Visualizer
class JourneyMapVisualizer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.nodes = [];
        this.connections = [];
        this.resize();
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.width = rect.width;
        this.height = rect.height;
        this.centerY = this.height / 2;
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.nodes = [];
        this.connections = [];
    }

    async animateJourney(steps) {
        this.clear();

        // Calculate positions for horizontal layout
        const nodeCount = steps.length + 2; // +2 for start and end
        const padding = 60;
        const spacing = (this.width - padding * 2) / (nodeCount - 1);
        const y = this.centerY;

        // Create start node
        const startNode = {
            x: padding,
            y: y,
            radius: 0,
            targetRadius: 35,
            text: 'Start',
            icon: '🎯',
            opacity: 0,
            state: 'pending' // pending, active, complete
        };
        this.nodes.push(startNode);

        // Create analysis step nodes
        const icons = ['🔍', '📊', '🔧', '👥', '✓'];
        steps.forEach((step, i) => {
            this.nodes.push({
                x: padding + spacing * (i + 1),
                y: y,
                radius: 0,
                targetRadius: 35,
                text: step.replace('✓ ', ''),
                icon: icons[i % icons.length],
                opacity: 0,
                state: 'pending'
            });
        });

        // Create end node
        const endNode = {
            x: this.width - padding,
            y: y,
            radius: 0,
            targetRadius: 40,
            text: 'Solution',
            icon: '✓',
            opacity: 0,
            state: 'pending'
        };
        this.nodes.push(endNode);

        // Animate start node
        await this.animateNode(startNode, 400);
        startNode.state = 'complete';

        // Animate each step
        for (let i = 1; i < this.nodes.length - 1; i++) {
            const node = this.nodes[i];
            const prevNode = this.nodes[i - 1];

            // Animate connection line
            await this.animateConnection(prevNode, node, 300);

            // Animate node appearing
            node.state = 'active';
            await this.animateNode(node, 400);
            await sleep(500);
            node.state = 'complete';
        }

        // Final connection to end
        const lastStep = this.nodes[this.nodes.length - 2];
        await this.animateConnection(lastStep, endNode, 300);

        // Animate end node
        endNode.state = 'active';
        await this.animateNode(endNode, 500);
        endNode.state = 'complete';
        endNode.text = 'Mapped!';
    }

    async animateConnection(from, to, duration) {
        const connection = { from, to, progress: 0 };
        this.connections.push(connection);

        const startTime = Date.now();

        return new Promise(resolve => {
            const animate = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                connection.progress = progress;

                this.draw();

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            };
            animate();
        });
    }

    async animateNode(node, duration) {
        const startTime = Date.now();

        return new Promise(resolve => {
            const animate = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);

                // Easing function
                const eased = 1 - Math.pow(1 - progress, 3);

                node.radius = node.targetRadius * eased;
                node.opacity = eased;

                this.draw();

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            };
            animate();
        });
    }

    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Draw connections
        this.connections.forEach(conn => {
            this.drawConnection(conn.from, conn.to, conn.progress);
        });

        // Draw nodes
        this.nodes.forEach(node => {
            this.drawNode(node);
        });
    }

    drawConnection(from, to, progress) {
        const ctx = this.ctx;
        const html = document.documentElement;
        const isDark = html.getAttribute('data-theme') !== 'light';

        // Calculate current endpoint of the line
        const currentX = from.x + (to.x - from.x) * progress;
        const currentY = from.y + (to.y - from.y) * progress;

        // Draw path background
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();

        // Draw animated line
        const gradient = ctx.createLinearGradient(from.x, from.y, currentX, currentY);
        gradient.addColorStop(0, isDark ? '#ff6b35' : '#ff6b35');
        gradient.addColorStop(1, isDark ? '#00d4ff' : '#0088aa');

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(currentX, currentY);
        ctx.stroke();

        // Draw moving particle at the end
        if (progress < 1) {
            ctx.fillStyle = isDark ? '#00d4ff' : '#0088aa';
            ctx.shadowBlur = 10;
            ctx.shadowColor = isDark ? '#00d4ff' : '#0088aa';
            ctx.beginPath();
            ctx.arc(currentX, currentY, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    drawNode(node) {
        if (node.opacity === 0) return;

        const ctx = this.ctx;
        const html = document.documentElement;
        const isDark = html.getAttribute('data-theme') !== 'light';

        // Pulse effect when active
        const pulseSize = node.state === 'active' ? Math.sin(Date.now() / 200) * 4 : 0;

        // Determine colors based on state
        let fillColor, strokeColor, glowColor;
        if (node.state === 'complete') {
            fillColor = isDark ? 'rgba(0, 212, 255, 0.2)' : 'rgba(0, 136, 170, 0.2)';
            strokeColor = isDark ? '#00d4ff' : '#0088aa';
            glowColor = isDark ? '#00d4ff' : '#0088aa';
        } else if (node.state === 'active') {
            fillColor = isDark ? 'rgba(255, 107, 53, 0.3)' : 'rgba(255, 107, 53, 0.2)';
            strokeColor = '#ff6b35';
            glowColor = '#ff6b35';
        } else {
            fillColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
            strokeColor = isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)';
            glowColor = 'transparent';
        }

        // Glow for active/complete nodes
        if (node.state !== 'pending') {
            ctx.shadowBlur = 15;
            ctx.shadowColor = glowColor;
        }

        // Draw node circle
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + pulseSize, 0, Math.PI * 2);
        ctx.fill();

        // Border
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.shadowBlur = 0;

        // Draw icon
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isDark ? '#ffffff' : '#1a2332';
        ctx.globalAlpha = node.opacity;
        ctx.fillText(node.icon, node.x, node.y);
        ctx.globalAlpha = 1;

        // Draw text below node with word wrapping
        ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = isDark ? '#a8b2d1' : '#5a6c84';
        ctx.textAlign = 'center';
        ctx.globalAlpha = node.opacity;

        // Word wrap the text
        const maxWidth = 90; // Maximum width for text
        const lineHeight = 14;
        const words = node.text.split(' ');
        const lines = [];
        let currentLine = '';

        for (let word of words) {
            const testLine = currentLine ? currentLine + ' ' + word : word;
            const metrics = ctx.measureText(testLine);

            if (metrics.width > maxWidth && currentLine) {
                lines.push(currentLine);
                currentLine = word;
            } else {
                currentLine = testLine;
            }
        }
        if (currentLine) {
            lines.push(currentLine);
        }

        // Limit to 3 lines max
        const displayLines = lines.slice(0, 3);
        if (lines.length > 3) {
            displayLines[2] = displayLines[2].substring(0, 12) + '...';
        }

        // Draw each line
        const startY = node.y + node.radius + 20;
        displayLines.forEach((line, i) => {
            ctx.fillText(line, node.x, startY + (i * lineHeight));
        });

        ctx.globalAlpha = 1;
    }
}

// Analysis phase
async function runAnalysisPhase(scenario) {
    const card = document.getElementById('analysis-card');
    const output = document.getElementById('output-analysis');
    const journeyCanvas = document.getElementById('analysis-mindmap');
    const status = document.getElementById('status-analysis');
    const progress = document.getElementById('progress-analysis');

    card.classList.add('active');
    status.textContent = 'Analyzing...';
    status.className = 'analysis-status working';

    // Show text output, hide journey map
    output.classList.remove('hidden');
    journeyCanvas.classList.remove('active');
    output.innerHTML = '';

    const steps = scenario.analysis;
    for (let i = 0; i < steps.length; i++) {
        await sleep(600 + Math.random() * 400);
        const progressPercent = ((i + 1) / steps.length) * 100;
        progress.style.width = `${progressPercent}%`;

        const line = document.createElement('div');
        line.className = 'analysis-line';
        line.textContent = steps[i];
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;
    }

    await sleep(500);

    status.textContent = 'Analysis Complete';
    status.className = 'analysis-status complete';
    card.classList.remove('active');
}

function selectScenario(index) {
    if (isRunning || !scenariosLoaded) return;
    currentScenario = index;
    updateScenarioDisplay();
    hideAnalysisAndServices();
}

function nextScenario() {
    if (isRunning || !scenariosLoaded) return;
    currentScenario = (currentScenario + 1) % scenarios.length;
    updateScenarioDisplay();
    hideAnalysisAndServices();
}

function prevScenario() {
    if (isRunning || !scenariosLoaded) return;
    currentScenario = (currentScenario - 1 + scenarios.length) % scenarios.length;
    updateScenarioDisplay();
    hideAnalysisAndServices();
}

function hideAnalysisAndServices() {
    const analysisSection = document.getElementById('analysis-section');
    const devCard = document.getElementById('service-dev');
    const aiCard = document.getElementById('service-ai');
    const cloudCard = document.getElementById('service-cloud');

    analysisSection.classList.remove('visible');
    devCard.classList.remove('visible');
    aiCard.classList.remove('visible');
    cloudCard.classList.remove('visible');
}

// Process Visualization
class ProcessVisualizer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.connections = [];
        this.particles = [];
        this.resize();
        this.animate();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    getServicePosition(serviceName) {
        const card = document.getElementById(`service-${serviceName}`);
        if (!card) return null;

        const rect = card.getBoundingClientRect();
        return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
        };
    }

    addConnection(from, to) {
        const fromPos = this.getServicePosition(from);
        const toPos = this.getServicePosition(to);

        if (!fromPos || !toPos) return;

        const connection = {
            from: fromPos,
            to: toPos,
            opacity: 1,
            createdAt: Date.now()
        };
        this.connections.push(connection);

        // Create particles
        for (let i = 0; i < 5; i++) {
            this.particles.push({
                x: fromPos.x,
                y: fromPos.y,
                targetX: toPos.x,
                targetY: toPos.y,
                progress: i * 0.2,
                size: Math.random() * 3 + 2
            });
        }
    }

    update() {
        this.connections = this.connections.filter(conn => {
            const age = Date.now() - conn.createdAt;
            conn.opacity = Math.max(0, 1 - age / 2000);
            return conn.opacity > 0;
        });

        this.particles = this.particles.filter(particle => {
            particle.progress += 0.02;
            particle.x = particle.x + (particle.targetX - particle.x) * 0.05;
            particle.y = particle.y + (particle.targetY - particle.y) * 0.05;
            return particle.progress < 1;
        });
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw connections
        this.connections.forEach(conn => {
            this.ctx.beginPath();
            this.ctx.strokeStyle = `rgba(255, 107, 53, ${conn.opacity * 0.6})`;
            this.ctx.lineWidth = 2;
            this.ctx.moveTo(conn.from.x, conn.from.y);
            this.ctx.lineTo(conn.to.x, conn.to.y);
            this.ctx.stroke();

            // Glow
            this.ctx.beginPath();
            this.ctx.strokeStyle = `rgba(255, 107, 53, ${conn.opacity * 0.3})`;
            this.ctx.lineWidth = 6;
            this.ctx.moveTo(conn.from.x, conn.from.y);
            this.ctx.lineTo(conn.to.x, conn.to.y);
            this.ctx.stroke();
        });

        // Draw particles
        this.particles.forEach(particle => {
            const gradient = this.ctx.createRadialGradient(
                particle.x, particle.y, 0,
                particle.x, particle.y, particle.size * 3
            );
            gradient.addColorStop(0, `rgba(0, 212, 255, ${1 - particle.progress})`);
            gradient.addColorStop(1, 'rgba(0, 212, 255, 0)');

            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size * 3, 0, Math.PI * 2);
            this.ctx.fillStyle = gradient;
            this.ctx.fill();

            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(0, 212, 255, ${1 - particle.progress})`;
            this.ctx.fill();
        });
    }

    animate() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}

// Service Workers
async function runDevelopmentService(scenario) {
    const service = 'dev';
    const card = document.getElementById(`service-${service}`);
    card.classList.add('active');

    updateStatus(service, 'Working...', 'working');

    const steps = scenario.solutions.dev;
    for (let i = 0; i < steps.length; i++) {
        await sleep(800 + Math.random() * 400);
        const progress = ((i + 1) / steps.length) * 100;
        updateProgress(service, progress);

        const type = steps[i].startsWith('✓') ? 'success' : 'working';
        addLog(service, steps[i], type);
    }

    updateStatus(service, 'Done ✓', 'complete');
    card.classList.remove('active');
}

async function runAIService(scenario) {
    const service = 'ai';
    const card = document.getElementById(`service-${service}`);
    card.classList.add('active');

    updateStatus(service, 'Working...', 'working');

    const steps = scenario.solutions.ai;
    for (let i = 0; i < steps.length; i++) {
        await sleep(900 + Math.random() * 500);
        const progress = ((i + 1) / steps.length) * 100;
        updateProgress(service, progress);

        const type = steps[i].startsWith('✓') ? 'success' : 'working';
        addLog(service, steps[i], type);
    }

    updateStatus(service, 'Done ✓', 'complete');
    card.classList.remove('active');
}

async function runCloudService(scenario) {
    const service = 'cloud';
    const card = document.getElementById(`service-${service}`);
    card.classList.add('active');

    updateStatus(service, 'Working...', 'working');

    const steps = scenario.solutions.cloud;
    for (let i = 0; i < steps.length; i++) {
        await sleep(750 + Math.random() * 450);
        const progress = ((i + 1) / steps.length) * 100;
        updateProgress(service, progress);

        const type = steps[i].startsWith('✓') ? 'success' : 'working';
        addLog(service, steps[i], type);
    }

    updateStatus(service, 'Done ✓', 'complete');
    card.classList.remove('active');
}

async function showCollaboration(scenario) {
    const collabMessages = scenario.collaboration;

    // Skip if no collaboration messages defined
    if (!collabMessages || !Array.isArray(collabMessages)) {
        return;
    }

    for (let msg of collabMessages) {
        await sleep(800);

        // Show visual connections between services
        const match = msg.match(/(\w+)\s*→\s*(\w+)/);
        if (match && window.processVisualizer) {
            const from = match[1].toLowerCase();
            const to = match[2].toLowerCase();
            if (from !== 'all') {
                window.processVisualizer.addConnection(from, to);
            }
        }
    }
}

// Main demo function
async function startDemo() {
    if (isRunning || !scenariosLoaded) return;
    isRunning = true;

    // Hide sections initially
    const analysisSection = document.getElementById('analysis-section');
    const devCard = document.getElementById('service-dev');
    const aiCard = document.getElementById('service-ai');
    const cloudCard = document.getElementById('service-cloud');

    analysisSection.classList.remove('visible');
    devCard.classList.remove('visible');
    aiCard.classList.remove('visible');
    cloudCard.classList.remove('visible');

    // Reset all outputs
    ['dev', 'ai', 'cloud'].forEach(service => {
        document.getElementById(`output-${service}`).innerHTML = '';
        updateProgress(service, 0);
        updateStatus(service, 'Ready', '');
    });
    document.getElementById('output-analysis').innerHTML = '';
    document.getElementById('progress-analysis').style.width = '0%';

    const scenario = scenarios[currentScenario];

    // Update hint during demo
    const problemHint = document.getElementById('problem-hint');
    problemHint.textContent = `🔥 Starting analysis...`;

    // Brief pause to show we're working
    await sleep(800);

    // PHASE 1: Show and run Analysis
    problemHint.textContent = `🔍 Phase 1: Analyzing your challenge...`;
    analysisSection.classList.add('visible');
    await sleep(300); // Let the animation start

    // Scroll to analysis section
    analysisSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    await runAnalysisPhase(scenario);

    await sleep(800);

    // PHASE 2: Show services and run solutions ONE BY ONE
    problemHint.textContent = `⚡ Phase 2: Building your solution...`;

    // Show and run Dev service
    devCard.classList.add('visible');
    await sleep(400);
    devCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    await runDevelopmentService(scenario);
    await sleep(600);

    // Show and run AI service
    aiCard.classList.add('visible');
    await sleep(400);
    aiCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    await runAIService(scenario);
    await sleep(600);

    // Show and run Cloud service
    cloudCard.classList.add('visible');
    await sleep(400);
    cloudCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    await runCloudService(scenario);
    await sleep(600);

    // Show success animation!
    showSuccessAnimation();

    // Show collaboration
    await showCollaboration(scenario);

    isRunning = false;

    // Update hint when complete
    problemHint.textContent = `✨ Complete! Use arrows to browse other scenarios or run this one again.`;
}

function scrollToContact() {
    document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
}

// Success Animation
function showSuccessAnimation() {
    const overlay = document.getElementById('success-overlay');
    const message = document.getElementById('success-message');

    overlay.classList.add('active');

    // Create confetti
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.top = '-10px';
        confetti.style.animationDelay = Math.random() * 0.5 + 's';
        overlay.appendChild(confetti);
    }

    // Remove overlay after animation
    setTimeout(() => {
        overlay.classList.remove('active');
        // Clean up confetti
        const allConfetti = overlay.querySelectorAll('.confetti');
        allConfetti.forEach(c => c.remove());
    }, 3500);
}

// Language Switcher
const languages = ['EN', 'DE', 'IT', 'FR', 'UR'];
const rtlLanguages = ['UR']; // Languages that use right-to-left text
let currentLanguageIndex = 0;
let translations = {};

async function loadTranslations(lang) {
    try {
        const response = await fetch(`translations/${lang.toLowerCase()}.json`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        translations = await response.json();
        console.log(`✅ Translations loaded for ${lang}`);
        return true;
    } catch (error) {
        console.error(`❌ Error loading translations for ${lang}:`, error);
        return false;
    }
}

function applyTranslations() {
    // Hero section
    document.querySelector('[data-i18n="hero.tagline"]').innerHTML = translations.hero.tagline;
    document.querySelector('[data-i18n="hero.subtitle"]').textContent = translations.hero.subtitle;

    // Demo section
    document.querySelector('[data-i18n="demo.sectionTitle"]').textContent = translations.demo.sectionTitle;
    document.querySelector('[data-i18n="demo.sectionSubtitle"]').textContent = translations.demo.sectionSubtitle;
    document.querySelector('[data-i18n="demo.challengeTitle"]').textContent = translations.demo.challengeTitle;
    document.querySelector('[data-i18n="demo.demoButton"]').textContent = translations.demo.demoButton;
    document.querySelector('[data-i18n="demo.customChallengeButton"]').textContent = translations.demo.customChallengeButton;
    document.querySelector('[data-i18n="demo.analysisTitle"]').textContent = translations.demo.analysisTitle;
    document.querySelector('[data-i18n="demo.analysisPlaceholder"]').textContent = translations.demo.analysisPlaceholder;

    // Service cards
    document.querySelector('[data-i18n="demo.serviceDevTitle"]').textContent = translations.demo.serviceDevTitle;
    document.querySelector('[data-i18n="demo.serviceDevTagline"]').textContent = translations.demo.serviceDevTagline;
    document.querySelector('[data-i18n="demo.serviceAiTitle"]').textContent = translations.demo.serviceAiTitle;
    document.querySelector('[data-i18n="demo.serviceAiTagline"]').textContent = translations.demo.serviceAiTagline;
    document.querySelector('[data-i18n="demo.serviceCloudTitle"]').textContent = translations.demo.serviceCloudTitle;
    document.querySelector('[data-i18n="demo.serviceCloudTagline"]').textContent = translations.demo.serviceCloudTagline;
    document.querySelector('[data-i18n="demo.successMessage"]').textContent = translations.demo.successMessage;

    // Benefits section
    document.querySelector('[data-i18n="benefits.sectionTitle"]').textContent = translations.benefits.sectionTitle;
    document.querySelector('[data-i18n="benefits.smartTitle"]').textContent = translations.benefits.smartTitle;
    document.querySelector('[data-i18n="benefits.smartText"]').textContent = translations.benefits.smartText;
    document.querySelector('[data-i18n="benefits.smbTitle"]').textContent = translations.benefits.smbTitle;
    document.querySelector('[data-i18n="benefits.smbText"]').textContent = translations.benefits.smbText;
    document.querySelector('[data-i18n="benefits.fastTitle"]').textContent = translations.benefits.fastTitle;
    document.querySelector('[data-i18n="benefits.fastText"]').textContent = translations.benefits.fastText;
    document.querySelector('[data-i18n="benefits.toolsTitle"]').textContent = translations.benefits.toolsTitle;
    document.querySelector('[data-i18n="benefits.toolsText"]').textContent = translations.benefits.toolsText;

    // Expertise section
    document.querySelector('[data-i18n="expertise.sectionTitle"]').textContent = translations.expertise.sectionTitle;
    document.querySelector('[data-i18n="expertise.sectionSubtitle"]').textContent = translations.expertise.sectionSubtitle;
    document.querySelector('[data-i18n="expertise.solidTitle"]').textContent = translations.expertise.solidTitle;
    document.querySelector('[data-i18n="expertise.solidText"]').textContent = translations.expertise.solidText;
    document.querySelector('[data-i18n="expertise.gdprTitle"]').textContent = translations.expertise.gdprTitle;
    document.querySelector('[data-i18n="expertise.gdprText"]').textContent = translations.expertise.gdprText;
    document.querySelector('[data-i18n="expertise.securityTitle"]').textContent = translations.expertise.securityTitle;
    document.querySelector('[data-i18n="expertise.securityText"]').textContent = translations.expertise.securityText;
    document.querySelector('[data-i18n="expertise.sustainableTitle"]').textContent = translations.expertise.sustainableTitle;
    document.querySelector('[data-i18n="expertise.sustainableText"]').textContent = translations.expertise.sustainableText;

    // Contact section
    document.querySelector('[data-i18n="contact.sectionTitle"]').textContent = translations.contact.sectionTitle;
    document.querySelector('[data-i18n="contact.sectionSubtitle"]').textContent = translations.contact.sectionSubtitle;
    document.querySelector('[data-i18n="contact.emailTitle"]').textContent = translations.contact.emailTitle;
    document.querySelector('[data-i18n="contact.callTitle"]').textContent = translations.contact.callTitle;
    document.querySelector('[data-i18n="contact.callLink"]').textContent = translations.contact.callLink;
    document.querySelector('[data-i18n="contact.chatTitle"]').textContent = translations.contact.chatTitle;
    document.querySelector('[data-i18n="contact.chatLink"]').textContent = translations.contact.chatLink;

    // Form section
    document.querySelector('[data-i18n="form.title"]').textContent = translations.form.title;
    document.querySelector('[data-i18n="form.subtitle"]').textContent = translations.form.subtitle;
    document.querySelector('[data-i18n="form.nameLabel"]').textContent = translations.form.nameLabel;
    document.querySelector('[data-i18n="form.emailLabel"]').textContent = translations.form.emailLabel;
    document.querySelector('[data-i18n="form.companyLabel"]').textContent = translations.form.companyLabel;
    document.querySelector('[data-i18n="form.challengeLabel"]').textContent = translations.form.challengeLabel;
    document.querySelector('[data-i18n="form.cancelButton"]').textContent = translations.form.cancelButton;
    document.querySelector('[data-i18n="form.submitButton"]').textContent = translations.form.submitButton;
    document.querySelector('[data-i18n="form.successTitle"]').textContent = translations.form.successTitle;
    document.querySelector('[data-i18n="form.successMessage"]').textContent = translations.form.successMessage;
    document.querySelector('[data-i18n="form.closeButton"]').textContent = translations.form.closeButton;

    // Footer
    document.querySelector('[data-i18n="footer.copyright"]').textContent = translations.footer.copyright;
    document.querySelector('[data-i18n="footer.privacy"]').textContent = translations.footer.privacy;
    document.querySelector('[data-i18n="footer.imprint"]').textContent = translations.footer.imprint;
}

async function toggleLanguage() {
    currentLanguageIndex = (currentLanguageIndex + 1) % languages.length;
    const newLanguage = languages[currentLanguageIndex];
    const languageCode = document.getElementById('language-code');

    languageCode.textContent = newLanguage;
    localStorage.setItem('language', newLanguage);

    // Set text direction (RTL for Urdu, LTR for others)
    const html = document.documentElement;
    if (rtlLanguages.includes(newLanguage)) {
        html.setAttribute('dir', 'rtl');
    } else {
        html.setAttribute('dir', 'ltr');
    }

    // Load and apply new translations
    await loadTranslations(newLanguage);
    applyTranslations();

    // Load scenarios for the new language
    await loadScenarios(newLanguage);

    // Update the scenario display with the new language
    updateScenarioDisplay();
}

// Load saved language on page load
async function loadLanguage() {
    const savedLanguage = localStorage.getItem('language') || 'EN';
    const languageCode = document.getElementById('language-code');

    currentLanguageIndex = languages.indexOf(savedLanguage);
    if (currentLanguageIndex === -1) currentLanguageIndex = 0;

    languageCode.textContent = savedLanguage;

    // Set text direction (RTL for Urdu, LTR for others)
    const html = document.documentElement;
    if (rtlLanguages.includes(savedLanguage)) {
        html.setAttribute('dir', 'rtl');
    } else {
        html.setAttribute('dir', 'ltr');
    }

    // Load translations and scenarios for the saved language
    await loadTranslations(savedLanguage);
    applyTranslations();
    await loadScenarios(savedLanguage);
}

// Theme Switcher
function toggleTheme() {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    const themeIcon = document.getElementById('theme-icon');

    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);

    // Update icon
    themeIcon.textContent = newTheme === 'light' ? '🌙' : '☀️';
}

// Load saved theme on page load
function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const html = document.documentElement;
    const themeIcon = document.getElementById('theme-icon');

    html.setAttribute('data-theme', savedTheme);
    themeIcon.textContent = savedTheme === 'light' ? '🌙' : '☀️';
}

// Scroll Reveal Animation
function initScrollReveal() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                // Optional: stop observing after reveal
                // observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe all elements with scroll-reveal classes
    const revealElements = document.querySelectorAll('.scroll-reveal, .scroll-reveal-left, .scroll-reveal-right, .scroll-reveal-scale');
    revealElements.forEach(el => observer.observe(el));
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Load saved theme and language (language loading also loads scenarios)
    loadTheme();
    await loadLanguage();

    // Initialize process visualizer
    const canvas = document.getElementById('processCanvas');
    window.processVisualizer = new ProcessVisualizer(canvas);

    window.addEventListener('resize', () => {
        window.processVisualizer.resize();
    });

    // Initialize scenario display
    updateScenarioDisplay();

    // Initialize scroll reveal animations
    initScrollReveal();
});

// Challenge Form Modal Functions
function openChallengeForm() {
    const modal = document.getElementById('challenge-modal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
}

function closeChallengeForm() {
    const modal = document.getElementById('challenge-modal');
    const form = document.getElementById('challenge-form');
    const successDiv = document.getElementById('form-success');

    modal.classList.remove('active');
    document.body.style.overflow = ''; // Restore scrolling

    // Reset form and success message
    form.reset();
    successDiv.classList.remove('active');
}

async function submitChallenge(event) {
    event.preventDefault();

    const form = document.getElementById('challenge-form');
    const successDiv = document.getElementById('form-success');
    const formData = new FormData(form);

    // Get form values
    const data = {
        name: formData.get('name'),
        email: formData.get('email'),
        company: formData.get('company'),
        challenge: formData.get('challenge')
    };

    console.log('Challenge submission:', data);

    // TODO: In production, send this to your backend API
    // Example:
    // try {
    //     const response = await fetch('/api/submit-challenge', {
    //         method: 'POST',
    //         headers: { 'Content-Type': 'application/json' },
    //         body: JSON.stringify(data)
    //     });
    //
    //     if (response.ok) {
    //         // Show success message
    //     }
    // } catch (error) {
    //     console.error('Submission error:', error);
    // }

    // For demo purposes, show success message immediately
    successDiv.classList.add('active');

    // Send email to hello@bitroastery.com using mailto (fallback)
    const subject = encodeURIComponent(`New Challenge Submission from ${data.name}`);
    const body = encodeURIComponent(
        `Name: ${data.name}\n` +
        `Email: ${data.email}\n` +
        `Company: ${data.company || 'N/A'}\n\n` +
        `Challenge:\n${data.challenge}`
    );

    // Open email client (optional - can be disabled)
    // window.location.href = `mailto:hello@bitroastery.com?subject=${subject}&body=${body}`;
}
