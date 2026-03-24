// Wait for DOM to Load
document.addEventListener('DOMContentLoaded', () => {
    // 1. Reveal Animations Config
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if(entry.isIntersecting) entry.target.classList.add('active');
        });
    }, { threshold: 0.1 });
    reveals.forEach(reveal => observer.observe(reveal));

    // 2. Initialize Core Functions
    initCharts();
    initTheme();
    initI18n();
    initInteractiveCards();
    
    // 3. Fetch National Database From Backend
    fetchNationalData();
    
    // 4. Initialize Back to Top behavior
    initBTT();
});

// A11y Accessibility: Text Size Adjustments
let currentFontSize = 16;
window.adjustTextSize = function(step) {
    if (step === 0) currentFontSize = 16;
    else if (step > 0 && currentFontSize < 24) currentFontSize += 2;
    else if (step < 0 && currentFontSize > 12) currentFontSize -= 2;
    document.documentElement.style.fontSize = `${currentFontSize}px`;
}

// A11y: Back To Top Button Visibility
function initBTT() {
    const bttBtn = document.getElementById('bttBtn');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 500) {
            bttBtn.classList.add('visible');
        } else {
            bttBtn.classList.remove('visible');
        }
    });
}

// Fetch Scarcity Data from Backend API
async function fetchNationalData() {
    const container = document.getElementById('allStatesGrid');
    try {
        const response = await fetch('http://localhost:3000/api/scarcity');
        if (!response.ok) throw new Error("Server response not OK");
        
        const data = await response.json();
        
        let html = '';
        data.forEach(st => {
            let colorClass = 'sev-low';
            if(st.i >= 70) colorClass = 'sev-high';
            else if(st.i >= 45) colorClass = 'sev-med';
            
            html += `<div class="db-row">
                <div class="db-col-1">${st.s}</div>
                <div class="db-col-2 ${colorClass}">${st.i}</div>
                <div class="db-col-3">${st.prob}</div>
            </div>`;
        });
        container.innerHTML = html;
        
        // V7: Trigger Visual Map Drawing callback after JSON sets
        if(typeof drawIndiaMap === 'function') drawIndiaMap(data);
        
        // V8: Trigger Graphical Bar Chart method natively
        if(typeof drawAllStatesBarChart === 'function') drawAllStatesBarChart(data);

    } catch(err) {
        console.error("Backend fetch failed:", err);
        container.innerHTML = `<div style="padding: 2rem; color: var(--danger); font-weight: 600; text-align: center;">⚠️ Unable to connect to backend server. Make sure server.js is running.</div>`;
    }
}

// POST Volunteer Signup to Backend
window.submitCampaignForm = async function(e) {
    e.preventDefault();
    const btn = document.getElementById('btnSubmitForm');
    const name = document.getElementById('campName').value;
    const contact = document.getElementById('campContact').value;
    const taskCheckboxes = document.querySelectorAll('input[name="tasks"]:checked');
    const tasks = Array.from(taskCheckboxes).map(cb => cb.value);

    // UX Feedback
    btn.disabled = true;
    btn.innerText = "Tracking...";

    try {
        const response = await fetch('http://localhost:3000/api/signup', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ name, contact, tasks })
        });
        
        if(response.ok) {
            document.getElementById('successMsg').style.display='block';
            document.getElementById('errorMsg').style.display='none';
            e.target.reset(); // clear form
        } else {
            throw new Error("Server rejected submission");
        }
    } catch(err) {
        console.error("Signup POST failed:", err);
        document.getElementById('errorMsg').style.display='block';
        document.getElementById('successMsg').style.display='none';
    } finally {
        btn.disabled = false;
        btn.innerText = "Sign Up & Track Record";
    }
}

// Cursor Tracking Interactive UI
function initInteractiveCards() {
    const cards = document.querySelectorAll('.interactive-card');
    if(window.matchMedia("(pointer: fine)").matches) {
        cards.forEach(card => {
            card.addEventListener('mousemove', e => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                const rotateX = ((y - centerY) / centerY) * -2; 
                const rotateY = ((x - centerX) / centerX) * 2;
                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
                card.style.boxShadow = `${-rotateY}px ${rotateX}px 25px rgba(0,0,0,0.15)`;
            });
            card.addEventListener('mouseleave', () => {
                card.style.transform = `perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)`;
                card.style.boxShadow = `0 8px 32px rgba(0, 0, 0, 0.05)`;
            });
        });
    }
}

// Disaster Predictor Module - V9 City-Based CGWB Data Extraction
window.runDisasterPrediction = async function() {
    const city = document.getElementById('disasterCity').value;
    
    document.querySelector('.waiting-state').style.display = 'none';
    const activeView = document.getElementById('activePrediction');
    activeView.style.display = 'block';
    
    // Show loading state
    document.getElementById('predRegionName').innerText = 'Extracting CGWB Data...';
    document.getElementById('predInsights').innerText = 'Connecting to Central Ground Water Board telemetry...';
    
    // Hide emergency elements
    const btnE = document.getElementById('btnEmergency');
    const msgE = document.getElementById('alertSuccessMsg');
    msgE.style.display = 'none';
    btnE.style.display = 'none';
    btnE.innerText = "\ud83d\udea8 Issue Emergency Relief Broadcast";
    btnE.disabled = false;
    
    try {
        const response = await fetch(`http://localhost:3000/api/city-predict?city=${encodeURIComponent(city)}`);
        if (!response.ok) throw new Error('Backend error');
        const profile = await response.json();
        
        // ===== ADMIN PANEL MERGE =====
        // Override server data with localStorage if available
        try {
            const storedRaw = localStorage.getItem('groundwaterData');
            if (storedRaw) {
                const storedData = JSON.parse(storedRaw);
                if (storedData[city]) {
                    Object.assign(profile, storedData[city]);
                    console.log(`[AquaGuard] Admin override applied for ${city}`);
                }
            }
        } catch(err) {
            console.warn('[AquaGuard] Could not read admin localStorage:', err);
        }
        
        setTimeout(() => {
            document.getElementById('predRegionName').innerText = profile.name;
            document.getElementById('predInsights').innerText = profile.insights;
            
            // Populate CGWB water quality details
            document.getElementById('cgwbCityHardness').innerText = profile.hardness + ' mg/L';
            document.getElementById('cgwbCityTDS').innerText = profile.tds + ' mg/L';
            document.getElementById('cgwbCityPH').innerText = profile.ph;
            document.getElementById('cgwbCityFluoride').innerText = profile.fluoride + ' mg/L';
            
            const tag = document.getElementById('predOverallRisk');
            tag.innerText = profile.risk;
            tag.className = 'tag ' + (profile.risk.includes('Danger') || profile.risk.includes('Critical') ? 'red' : (profile.risk.includes('Warning') ? 'yellow' : 'green'));
            
            if(profile.risk.includes('Danger') || profile.risk.includes('Critical')) {
                btnE.style.display = 'block';
            }
            
            animateThreatBar('predFlood', profile.flood);
            animateThreatBar('predDrought', profile.drought);
            animateThreatBar('predCyclone', profile.cyclone);
        }, 800);
        
    } catch(err) {
        console.error('City prediction fetch failed:', err);
        document.getElementById('predRegionName').innerText = 'Connection Error';
        document.getElementById('predInsights').innerText = 'Please make sure the backend server (server.js) is running on port 3000.';
    }
}

function animateThreatBar(idPrefix, val) {
    const bar = document.getElementById(idPrefix);
    const txt = document.getElementById(idPrefix + 'Txt');
    setTimeout(() => {
        bar.style.width = val + '%';
        txt.innerText = val + '%';
    }, 100);
}

// UI Toggles & Interactions
function initTheme() {
    const themeBtn = document.getElementById('themeToggle');
    const currentTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    themeBtn.textContent = currentTheme === 'light' ? '🌙' : '☀️';

    themeBtn.addEventListener('click', () => {
        const root = document.documentElement;
        const newTheme = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        root.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        themeBtn.textContent = newTheme === 'light' ? '🌙' : '☀️';
    });
}

const i18n = {
    en: {
        navHome: "Home", navMonitoring: "Monitoring", navPredictor: "AI Predictor", navScarcity: "National Data", navReports: "Lab Reports", navPurification: "Purification", navJoin: "Join Campaign"
    },
    hi: {
        navHome: "होम", navMonitoring: "निगरानी", navPredictor: "एआई भविष्यवाणी", navScarcity: "राष्ट्रीय डेटा", navReports: "लैब रिपोर्ट", navPurification: "जल शोधन", navJoin: "अभियान से जुड़ें"
    }
};

function initI18n() {
    document.getElementById('langSwitch').addEventListener('change', (e) => {
        const lang = e.target.value;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (i18n[lang] && i18n[lang][key]) el.innerHTML = i18n[lang][key];
        });
    });
}

function initCharts() {
    const ctx = document.getElementById('groundwaterChart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            datasets: [{
                label: 'Aquifer Depth (Meters below surface)',
                data: [12.5, 13.0, 14.2, 16.5, 18.2, 19.5, 17.0, 14.5, 12.0, 11.5, 11.8, 12.2],
                borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderWidth: 2,
                pointBackgroundColor: '#22d3ee', pointBorderColor: '#fff', fill: true, tension: 0.4
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { reverse: true } } }
    });
}

// Active Nav State logic
window.addEventListener('scroll', () => {
    let current = '';
    const sections = document.querySelectorAll('section');
    sections.forEach(section => {
        if (pageYOffset >= section.offsetTop - 150) current = section.getAttribute('id');
    });
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href').includes(current)) link.classList.add('active');
    });
});

// ----------------------------------------------------
// V6: CGWB Regional Hardness Extractor Fetches
// ----------------------------------------------------
window.extractCgwbData = async function() {
    const region = document.getElementById('cgwbRegionSelect').value;
    const resultBox = document.getElementById('cgwbResult');
    const valText = document.getElementById('cgwbHardnessVal');
    const badge = document.getElementById('cgwbStatusBadge');
    const bar = document.getElementById('cgwbSafeBar');
    const purpose = document.getElementById('cgwbPurposeVal');

    // UI Loading state
    resultBox.style.display = 'block';
    valText.innerText = "Extracting...";
    purpose.innerText = "Connecting to CGWB database node...";
    badge.innerText = "Waiting";
    badge.className = "tag";
    bar.style.width = "0%";
    
    try {
        const response = await fetch(`http://localhost:3000/api/cgwb-hardness?region=${encodeURIComponent(region)}`);
        if (!response.ok) throw new Error("Backend response error");
        
        const data = await response.json();
        
        // Wait minor delay for authentic "Extraction" feel UX
        setTimeout(() => {
            valText.innerText = `${data.hardness} mg/L CaCO3`;
            purpose.innerText = data.purpose;
            badge.innerText = data.status;
            
            // Format Risk Bar logic
            if(data.status === "Safe") {
                badge.className = "tag green";
                bar.style.background = "var(--success)";
                bar.style.width = "25%"; // Visual safe metric
            } else if (data.status === "Warning") {
                badge.className = "tag yellow";
                bar.style.background = "var(--warning)";
                bar.style.width = "65%";
            } else if (data.status === "Harmful") {
                badge.className = "tag red";
                bar.style.background = "var(--danger)";
                bar.style.width = "95%"; // Visual harmful overflow
            }
        }, 600);
        
    } catch(err) {
        console.error("CGWB Backend Fetch Failed:", err);
        valText.innerText = "Extraction Error";
        purpose.innerText = "Please ensure Node backend is running.";
        bar.style.width = "0%";
    }
};

// ----------------------------------------------------
// V7: Final Masterpiece Enhancements Base Framework
// ----------------------------------------------------

// Feature A: Google GeoCharts API Map Constructor
let geoChartLoaded = false;
google.charts.load('current', { 'packages': ['geochart'] });
google.charts.setOnLoadCallback(() => { geoChartLoaded = true; });

window.drawIndiaMap = function(scarcityDataArray) {
    if (!geoChartLoaded) { setTimeout(() => drawIndiaMap(scarcityDataArray), 500); return; }
    
    const dataTable = new google.visualization.DataTable();
    dataTable.addColumn('string', 'State');
    dataTable.addColumn('number', 'Severity Index');

    const rows = scarcityDataArray.map(st => {
        let cleanName = st.s.replace(' (UT)', '');
        return [cleanName, st.i];
    });
    
    dataTable.addRows(rows);

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    const options = {
        region: 'IN', // Bound to India borders
        displayMode: 'regions',
        resolution: 'provinces',
        colorAxis: {colors: ['#10b981', '#f59e0b', '#dc2626']},
        backgroundColor: 'transparent',
        datalessRegionColor: isDark ? '#1e293b' : '#e2e8f0',
        defaultColor: 'var(--glass-bg)',
        keepAspectRatio: true
    };

    const targetDiv = document.getElementById('indiaGeoChart');
    if(targetDiv) {
        const chart = new google.visualization.GeoChart(targetDiv);
        chart.draw(dataTable, options);
    }
}

// Feature B: Mathematical Rainwater ROI Calculator
window.calculateRainwater = function() {
    const sqft = parseFloat(document.getElementById('rwArea').value);
    const rain_mm = parseFloat(document.getElementById('rwRegion').value);
    const resultSpan = document.getElementById('rwResult');
    
    if(!sqft || isNaN(sqft) || sqft <= 0) {
        resultSpan.innerText = "Please specify a valid rooftop area.";
        return;
    }
    
    // Core Formula => Area(sqm) * Rainfall(m) * Eff(0.85 typical hard-roof logic)
    // 1 sqft = 0.0929 sqm | 1 mm = 0.001 m | Vol(L) = Vol(m3) * 1000
    // Algorithm simplifies perfectly to -> sqft * 0.0929 * rain_mm * 0.85
    const computedLiters = Math.floor(sqft * 0.0929 * rain_mm * 0.85);
    
    // Animate Output counter natively
    let current = 0;
    const increment = Math.ceil(computedLiters / 40);
    const timer = setInterval(() => {
        current += increment;
        if(current >= computedLiters) {
            current = computedLiters;
            clearInterval(timer);
        }
        resultSpan.innerText = current.toLocaleString() + " Liters / Year";
    }, 25);
}

// Feature C: Simulated Backend Broadcast Trigger Alert
window.triggerDisasterAlert = async function() {
    const btn = document.getElementById('btnEmergency');
    const msg = document.getElementById('alertSuccessMsg');
    
    btn.disabled = true;
    btn.innerText = "Broadcasting Signals To Network...";
    
    try {
        const response = await fetch('http://localhost:3000/api/trigger-alert', { method: 'POST' });
        const data = await response.json();
        
        msg.style.display = 'block';
        msg.color = "var(--danger)";
        msg.innerText = `[SUCCESS] Secure API ping executed. Emergency protocols broadcasted to ${data.count} field relief volunteers globally.`;
        btn.innerText = "Broadcast Dispatched Successfully";
    } catch(err) {
        msg.style.display = 'block';
        msg.innerText = "Internal Server Error: Node Broadcast system offline.";
        btn.disabled = false;
        btn.innerText = "🚨 Retry Emergency Relief Trigger";
    }
};

// Feature D: GPS Geolocation Tracking Mapping Algorithm
window.locateNearestLab = function() {
    const container = document.getElementById('labMapContainer');
    const iframe = document.getElementById('labMapIframe');
    container.style.display = 'block';
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = pos.coords.latitude;
                const lon = pos.coords.longitude;
                iframe.src = `https://maps.google.com/maps?q=Water+Testing+Laboratory+${lat},${lon}&z=13&output=embed`;
            },
            (err) => {
                // Fallback rendering
                console.warn("Geolocation denied. Falling back to Central Indian framework.");
                iframe.src = `https://maps.google.com/maps?q=Water+Testing+Laboratory+New+Delhi&z=11&output=embed`;
            }
        );
    } else {
        iframe.src = `https://maps.google.com/maps?q=Water+Testing+Laboratory+India&z=5&output=embed`;
    }
}

// ----------------------------------------------------
// V8: Ultimate Graphical & UI/UX Polish Framework
// ----------------------------------------------------

// Feature A: Graphical Representation of All 36 States inside a Bar Chart
window.drawAllStatesBarChart = function(dataArray) {
    const ctx = document.getElementById('allStatesBarChart');
    if(!ctx) return;
    
    // Check if chart already exists and destroy it safely
    if(window.statesBarChartInstance) {
        window.statesBarChartInstance.destroy();
    }
    
    const labels = dataArray.map(st => st.s.replace(' (UT)', ''));
    const dataVals = dataArray.map(st => st.i);
    const bgColors = dataVals.map(v => v >= 70 ? '#ef4444' : (v >= 45 ? '#f59e0b' : '#10b981'));

    window.statesBarChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Scarcity Severity Index',
                data: dataVals,
                backgroundColor: bgColors,
                borderRadius: 4,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.1)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: 'rgba(0,0,0,0.8)', titleFont: {size:14}, bodyFont: {size:14} }
            },
            scales: {
                y: { beginAtZero: true, max: 100, grid: { color: 'rgba(150,150,150,0.1)' } },
                x: { ticks: { autoSkip: false, maxRotation: 90, minRotation: 45, font: {size: 11} }, grid: { display: false } }
            },
            animation: { duration: 2500, easing: 'easeOutQuart' }
        }
    });
}

// Feature B: DOM Top-Level Scroll Progress Bar Tracker
window.addEventListener('scroll', () => {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    const scrollBar = document.getElementById('scrollProgress');
    if(scrollBar) scrollBar.style.width = scrolled + '%';
});

// Feature C: JavaScript Liquid Click Ripples universally injected
document.addEventListener('click', function(e) {
    const target = e.target;
    // Activate ripple on designated UI clusters dynamically
    if(target.classList.contains('btn') || target.closest('.interactive-card')) {
        const bound = target.closest('.interactive-card') || target;
        
        // Disable ripple on heavy map iframes to prevent bubbling glitches
        if(bound.id === 'labMapContainer' || bound.id === 'indiaGeoChart') return;
        
        const circle = document.createElement('span');
        const diameter = Math.max(bound.clientWidth, bound.clientHeight);
        const radius = diameter / 2;
        const rect = bound.getBoundingClientRect();
        
        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${e.clientX - rect.left - radius}px`;
        circle.style.top = `${e.clientY - rect.top - radius}px`;
        circle.classList.add('ripple');

        // Prevent memory stack overflow by popping old ripples
        const existingRipple = bound.querySelector('.ripple');
        if (existingRipple) existingRipple.remove();

        bound.appendChild(circle);

        setTimeout(() => circle.remove(), 600);
    }
});
