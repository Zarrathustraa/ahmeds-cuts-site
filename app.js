// ===== AHMED'S CUTS - BOOKING & ANALYTICS ENGINE =====

// ===== ANALYTICS TRACKER =====
const Analytics = {
    storageKey: 'ahmeds_analytics',

    init() {
        const data = this.getData();
        const sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        const isNew = !localStorage.getItem('ahmeds_visitor_id');
        const visitorId = localStorage.getItem('ahmeds_visitor_id') || 'v_' + Date.now();

        if (isNew) localStorage.setItem('ahmeds_visitor_id', visitorId);

        data.totalVisits = (data.totalVisits || 0) + 1;
        if (isNew) data.uniqueVisitors = (data.uniqueVisitors || 0) + 1;

        // Track visit
        if (!data.visits) data.visits = [];
        const today = new Date().toISOString().split('T')[0];
        const todayVisit = data.visits.find(v => v.date === today);
        if (todayVisit) { todayVisit.count++; }
        else { data.visits.push({ date: today, count: 1 }); }

        // Track referrer
        if (!data.referrers) data.referrers = {};
        const ref = document.referrer ? new URL(document.referrer).hostname : 'Direct';
        data.referrers[ref] = (data.referrers[ref] || 0) + 1;

        // Session timing
        this._sessionStart = Date.now();
        data.totalSessionTime = data.totalSessionTime || 0;
        data.sessionCount = (data.sessionCount || 0) + 1;

        this.setData(data);

        // Track session duration on leave
        window.addEventListener('beforeunload', () => {
            const d = this.getData();
            d.totalSessionTime += Math.floor((Date.now() - this._sessionStart) / 1000);
            this.setData(d);
        });
    },

    getData() {
        try { return JSON.parse(localStorage.getItem(this.storageKey) || '{}'); }
        catch { return {}; }
    },
    setData(data) { localStorage.setItem(this.storageKey, JSON.stringify(data)); },

    trackBooking(booking) {
        const data = this.getData();
        if (!data.bookings) data.bookings = [];
        data.bookings.unshift({ ...booking, timestamp: new Date().toISOString() });
        data.totalBookings = (data.totalBookings || 0) + 1;

        if (!data.servicePopularity) data.servicePopularity = {};
        const svcName = booking.service.split(' - ')[0];
        data.servicePopularity[svcName] = (data.servicePopularity[svcName] || 0) + 1;

        this.setData(data);
    },

    getStats() {
        const data = this.getData();
        const avgTime = data.sessionCount ? Math.floor((data.totalSessionTime || 0) / data.sessionCount) : 0;
        return {
            totalVisits: data.totalVisits || 0,
            uniqueVisitors: data.uniqueVisitors || 0,
            totalBookings: data.totalBookings || 0,
            avgSessionTime: avgTime,
            visits: (data.visits || []).slice(-14),
            bookings: (data.bookings || []).slice(0, 20),
            servicePopularity: data.servicePopularity || {},
            referrers: data.referrers || {}
        };
    }
};

Analytics.init();

// ===== NAVBAR =====
const navbar = document.getElementById('navbar');
const mobileToggle = document.getElementById('mobileToggle');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
});

mobileToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
    mobileToggle.innerHTML = navLinks.classList.contains('open')
        ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
});

document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
    });
});

// ===== BOOKING SYSTEM =====
let currentStep = 1;
let selectedService = '';
let selectedDate = '';
let selectedTime = '';

// Set min date to today
const dateInput = document.getElementById('bookingDate');
const today = new Date().toISOString().split('T')[0];
dateInput.setAttribute('min', today);
dateInput.value = today;

// Disable Sundays
dateInput.addEventListener('input', function() {
    const d = new Date(this.value + 'T12:00:00');
    if (d.getDay() === 0) {
        alert("We're closed on Sundays. Please pick another day.");
        this.value = '';
    }
    selectedDate = this.value;
    updateSummary();
});

// Service selection from cards
function selectService(btn) {
    const card = btn.closest('.service-card');
    const svc = card.dataset.service;
    const price = card.dataset.price;
    selectedService = svc + ' - $' + price;

    // Also check the radio in the booking form
    const radios = document.querySelectorAll('#step1 input[name="service"]');
    radios.forEach(r => {
        if (r.value.includes(svc)) r.checked = true;
    });

    // Scroll to booking
    document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => nextStep(2), 600);
}

// Time slot selection
document.querySelectorAll('.time-slot').forEach(slot => {
    slot.addEventListener('click', function() {
        if (this.classList.contains('unavailable')) return;
        document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
        this.classList.add('selected');
        selectedTime = this.dataset.time;
        updateSummary();
    });
});

// Radio service selection
document.querySelectorAll('input[name="service"]').forEach(radio => {
    radio.addEventListener('change', function() {
        selectedService = this.value;
        updateSummary();
    });
});

function nextStep(step) {
    if (step === 2 && !selectedService) {
        const checked = document.querySelector('input[name="service"]:checked');
        if (!checked) { alert('Please select a service'); return; }
        selectedService = checked.value;
    }
    if (step === 3) {
        if (!selectedDate) { alert('Please select a date'); return; }
        if (!selectedTime) { alert('Please select a time slot'); return; }
    }

    currentStep = step;
    document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
    document.getElementById('step' + step).classList.add('active');

    document.querySelectorAll('.booking-steps .step').forEach(s => {
        const sNum = parseInt(s.dataset.step);
        s.classList.toggle('active', sNum === step);
        s.classList.toggle('completed', sNum < step);
    });

    updateSummary();
}

function prevStep(step) {
    currentStep = step;
    document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
    document.getElementById('step' + step).classList.add('active');

    document.querySelectorAll('.booking-steps .step').forEach(s => {
        const sNum = parseInt(s.dataset.step);
        s.classList.toggle('active', sNum === step);
        s.classList.toggle('completed', sNum < step);
    });
}

function updateSummary() {
    document.getElementById('summaryService').textContent = selectedService || '-';
    document.getElementById('summaryDate').textContent = selectedDate
        ? new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
        : '-';
    document.getElementById('summaryTime').textContent = selectedTime || '-';
}

// Form submission
document.getElementById('bookingForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email').value.trim();
    const notes = document.getElementById('notes').value.trim();

    if (!name || !phone || !email) { alert('Please fill in all required fields'); return; }

    const booking = {
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
        name, phone, email, notes
    };

    // Track in analytics
    Analytics.trackBooking(booking);

    // Show confirmation
    const dateFormatted = new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    document.getElementById('confirmDetails').innerHTML = `
        <div class="summary-row"><span>Service:</span><span>${selectedService}</span></div>
        <div class="summary-row"><span>Date:</span><span>${dateFormatted}</span></div>
        <div class="summary-row"><span>Time:</span><span>${selectedTime}</span></div>
        <div class="summary-row"><span>Name:</span><span>${name}</span></div>
        <div class="summary-row"><span>Phone:</span><span>${phone}</span></div>
        <div class="summary-row"><span>Email:</span><span>${email}</span></div>
    `;

    document.getElementById('bookingForm').style.display = 'none';
    document.querySelector('.booking-steps').style.display = 'none';
    document.getElementById('bookingConfirmation').style.display = 'block';
});

function resetBooking() {
    currentStep = 1;
    selectedService = ''; selectedDate = ''; selectedTime = '';
    document.getElementById('bookingForm').reset();
    document.getElementById('bookingForm').style.display = 'block';
    document.querySelector('.booking-steps').style.display = 'flex';
    document.getElementById('bookingConfirmation').style.display = 'none';
    document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
    document.getElementById('step1').classList.add('active');
    document.querySelectorAll('.booking-steps .step').forEach(s => {
        s.classList.remove('active', 'completed');
    });
    document.querySelector('.booking-steps .step[data-step="1"]').classList.add('active');
    document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
    dateInput.value = today;
}

// ===== ADMIN ANALYTICS PANEL =====
// Press Ctrl+Shift+A to open
document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        e.preventDefault();
        toggleAdmin();
    }
});

function toggleAdmin() {
    const panel = document.getElementById('adminPanel');
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) renderAnalytics();
}

let visitsChartInstance = null;
let servicesChartInstance = null;

function renderAnalytics() {
    const stats = Analytics.getStats();

    document.getElementById('totalVisits').textContent = stats.totalVisits;
    document.getElementById('uniqueVisitors').textContent = stats.uniqueVisitors;
    document.getElementById('totalBookings').textContent = stats.totalBookings;

    const mins = Math.floor(stats.avgSessionTime / 60);
    const secs = stats.avgSessionTime % 60;
    document.getElementById('avgTime').textContent = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

    // Visits Chart
    if (visitsChartInstance) visitsChartInstance.destroy();
    const visitsCtx = document.getElementById('visitsChart').getContext('2d');
    visitsChartInstance = new Chart(visitsCtx, {
        type: 'line',
        data: {
            labels: stats.visits.map(v => { const d = new Date(v.date + 'T12:00:00'); return d.toLocaleDateString('en-US', {month:'short',day:'numeric'}); }),
            datasets: [{
                label: 'Visits',
                data: stats.visits.map(v => v.count),
                borderColor: '#c9a84c',
                backgroundColor: 'rgba(201,168,76,0.1)',
                tension: 0.4, fill: true, pointRadius: 4,
                pointBackgroundColor: '#c9a84c'
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#666' } },
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#666', stepSize: 1 }, beginAtZero: true }
            }
        }
    });

    // Services Chart
    if (servicesChartInstance) servicesChartInstance.destroy();
    const svcCtx = document.getElementById('servicesChart').getContext('2d');
    const svcLabels = Object.keys(stats.servicePopularity);
    const svcData = Object.values(stats.servicePopularity);
    servicesChartInstance = new Chart(svcCtx, {
        type: 'doughnut',
        data: {
            labels: svcLabels.length ? svcLabels : ['No data yet'],
            datasets: [{
                data: svcData.length ? svcData : [1],
                backgroundColor: svcLabels.length
                    ? ['#c9a84c', '#a88a3d', '#0f3460', '#16213e', '#1a1a2e', '#2d4a7a']
                    : ['rgba(255,255,255,0.1)'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { position: 'bottom', labels: { color: '#999', padding: 16, font: { size: 12 } } } }
        }
    });

    // Recent Bookings
    const bookingsList = document.getElementById('recentBookings');
    if (stats.bookings.length === 0) {
        bookingsList.innerHTML = '<p class="no-data">No bookings yet</p>';
    } else {
        bookingsList.innerHTML = stats.bookings.map(b => `
            <div class="booking-item">
                <div>
                    <div class="bi-name">${b.name}</div>
                    <div class="bi-service">${b.service}</div>
                </div>
                <div style="text-align:right;">
                    <div class="bi-time">${new Date(b.date + 'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>
                    <div class="bi-time">${b.time}</div>
                </div>
            </div>
        `).join('');
    }

    // Traffic Sources
    const trafficEl = document.getElementById('trafficSources');
    const refs = Object.entries(stats.referrers).sort((a,b) => b[1] - a[1]);
    if (refs.length === 0) {
        trafficEl.innerHTML = '<p class="no-data">No traffic data yet</p>';
    } else {
        const total = refs.reduce((s, r) => s + r[1], 0);
        trafficEl.innerHTML = refs.map(([source, count]) => `
            <div class="traffic-item">
                <span>${source}</span>
                <span>${Math.round(count/total*100)}% (${count})</span>
            </div>
        `).join('');
    }
}

// ===== SCROLL ANIMATIONS =====
const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

document.querySelectorAll('.service-card, .review-card, .gallery-item, .contact-item').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
});

// ===== SMOOTH SCROLL FOR SERVICE CARD BUTTONS =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
    });
});
