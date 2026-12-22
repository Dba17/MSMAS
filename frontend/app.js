const API_URL = 'http://localhost:3000/api';

// Global Session Check
const currentUser = JSON.parse(localStorage.getItem('currentUser'));
const currentPage = window.location.pathname.split('/').pop();

if (!currentUser && currentPage !== 'login.html') {
    window.location.href = 'login.html';
}

if (currentUser) {
    if (currentPage === 'login.html') {
        // Already logged in, redirect to appropriate start page
        if (currentUser.role === 'Admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'index.html';
        }
    }
    
    // Admin specific restrictions
    if (currentUser.role === 'Admin' && (currentPage === 'marks.html' || currentPage === 'index.html')) {
        window.location.href = 'admin.html';
    }
}


// Global Nav Handling (Dynamic Logout/Admin links)
document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('nav');
    if (nav && currentUser) {
        // Add Admin Link if admin
        if (currentUser.role === 'Admin' && !document.getElementById('nav-admin')) {
            const adminLink = document.createElement('a');
            adminLink.href = 'admin.html';
            adminLink.id = 'nav-admin';
            adminLink.innerText = 'Admin Dashboard';
            if (currentPage === 'admin.html') adminLink.className = 'active';
            nav.prepend(adminLink);
        }

        // Add Logout Button
        if (!document.getElementById('nav-logout')) {
            const logoutLink = document.createElement('a');
            logoutLink.href = '#';
            logoutLink.id = 'nav-logout';
            logoutLink.innerText = 'Logout';
            logoutLink.style.color = 'var(--danger-color)';
            logoutLink.addEventListener('click', (e) => {
                e.preventDefault();
                localStorage.removeItem('currentUser');
                window.location.href = 'login.html';
            });
            nav.appendChild(logoutLink);
        }
    }
});

// Handle Auth Toggles (Login/Register)
const showRegister = document.getElementById('showRegister');
const showLogin = document.getElementById('showLogin');
const loginSection = document.getElementById('loginSection');
const registerSection = document.getElementById('registerSection');

if (showRegister) {
    showRegister.onclick = (e) => {
        e.preventDefault();
        loginSection.classList.add('hidden');
        registerSection.classList.remove('hidden');
    }
}

if (showLogin) {
    showLogin.onclick = (e) => {
        e.preventDefault();
        registerSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
    }
}

// Registration Dynamic Fields
const regRole = document.getElementById('reg_role');
const homeroomFields = document.getElementById('homeroomFields');
const teacherFields = document.getElementById('teacherFields');

if (regRole) {
    regRole.onchange = () => {
        if (regRole.value === 'HomeRoom Teacher') {
            homeroomFields.classList.remove('hidden');
            teacherFields.classList.add('hidden');
        } else if (regRole.value === 'Teacher') {
            homeroomFields.classList.add('hidden');
            teacherFields.classList.remove('hidden');
        } else {
            homeroomFields.classList.add('hidden');
            teacherFields.classList.add('hidden');
        }
    }

    // Populate registration subject list
    fetch(`${API_URL}/subjects`).then(r => r.json()).then(subs => {
        const subSelect = document.getElementById('reg_subject');
        if (subSelect) {
            subs.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s.subject_id;
                opt.innerText = s.name;
                subSelect.appendChild(opt);
            });
        }
    });
}

// Handle Login Form Flow
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email_address = document.getElementById('login_email').value;
        const password = document.getElementById('login_password').value;

        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email_address, password })
            });
            const data = await res.json();
            if (res.ok) {
                localStorage.setItem('currentUser', JSON.stringify(data.user));
                if (data.user.role === 'Admin') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'index.html';
                }
            } else {
                document.getElementById('loginMessage').innerText = '❌ ' + (data.error || 'Login failed');
                document.getElementById('loginMessage').style.color = 'var(--danger-color)';
            }
        } catch (err) { console.error(err); }
    });
}

// Handle Registration Form Flow
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            full_name: document.getElementById('reg_name').value,
            email_address: document.getElementById('reg_email').value,
            password: document.getElementById('reg_password').value,
            role: document.getElementById('reg_role').value,
            class_name: document.getElementById('reg_class').value,
            subject_id: document.getElementById('reg_subject').value
        };

        try {
            const res = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (res.ok) {
                document.getElementById('registerMessage').innerText = '✔️ Registered successfully! Please Login.';
                document.getElementById('registerMessage').style.color = 'var(--success-color)';
                setTimeout(() => showLogin.click(), 2000);
            } else {
                document.getElementById('registerMessage').innerText = '❌ ' + (data.error || 'Registration failed');
                document.getElementById('registerMessage').style.color = 'var(--danger-color)';
            }
        } catch (err) { console.error(err); }
    });
}

// REST OF THE SCRIPT

// Handle Student Registration
const studentForm = document.getElementById('studentForm');
if (studentForm) {
    studentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            enrollment_id: document.getElementById('enrollment_id').value,
            first_name: document.getElementById('first_name').value,
            last_name: document.getElementById('last_name').value,
            gender: document.getElementById('gender').value,
            grade: document.getElementById('grade').value,
            academic_year: document.getElementById('academic_year').value,
            semester: document.getElementById('semester').value
        };

        try {
            const res = await fetch(`${API_URL}/students`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (res.ok) {
                document.getElementById('studentMessage').innerText = '✔️ ' + data.message;
                studentForm.reset();
            } else {
                document.getElementById('studentMessage').style.color = 'var(--danger-color)';
                document.getElementById('studentMessage').innerText = '❌ ' + (data.error || 'Registration failed');
            }
        } catch (err) {
            console.error(err);
        }
    });
}

// Handle Loading dropdowns for Marks Entry
const studentSelect = document.getElementById('studentSelect');
const subjectInputs = document.getElementById('subjectInputs');
const marksForm = document.getElementById('marksForm');

async function populateMarksForm() {
    try {
        const [studentRes, subjectRes] = await Promise.all([
            fetch(`${API_URL}/students`),
            fetch(`${API_URL}/subjects`)
        ]);

        const students = await studentRes.json();
        const subjects = await subjectRes.json();

        // Populate Students
        if (studentSelect) {
            studentSelect.innerHTML = '<option value="">-- Select Student --</option>';
            students.forEach(s => {
                studentSelect.innerHTML += `<option value="${s.student_id}">${s.enrollment_id} - ${s.first_name} ${s.last_name}</option>`;
            });
        }

        // Populate Subject Inputs
        if (subjectInputs) {
            subjectInputs.innerHTML = '';
            subjects.forEach(sub => {
                subjectInputs.innerHTML += `
                    <div class="form-group">
                        <label>${sub.name}</label>
                        <input type="number" name="subject_${sub.subject_id}" data-subid="${sub.subject_id}" min="0" max="100" placeholder="Score (0-100)" required>
                    </div>
                `;
            });
        }
    } catch (err) {
        console.error("Failed fetching data", err);
    }
}

if (studentSelect && subjectInputs) {
    populateMarksForm();
}

if (marksForm) {
    marksForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const student_id = studentSelect.value;
        const marks = [];

        // Collect all input elements inside subjectInputs
        const inputs = subjectInputs.querySelectorAll('input');
        inputs.forEach(input => {
            marks.push({
                subject_id: parseInt(input.getAttribute('data-subid')),
                score: parseFloat(input.value)
            });
        });

        try {
            const res = await fetch(`${API_URL}/marks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ student_id, marks })
            });

            const data = await res.json();
            if (res.ok) {
                document.getElementById('marksMessage').innerText = '✔️ ' + data.message;
                marksForm.reset();
            } else {
                document.getElementById('marksMessage').style.color = 'var(--danger-color)';
                document.getElementById('marksMessage').innerText = '❌ ' + (data.error || 'Failed submitting');
            }
        } catch (err) {
            console.error(err);
        }
    });
}

// Handle Report Generation
const reportFilterForm = document.getElementById('reportFilterForm');

if (reportFilterForm) {
    reportFilterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const year = document.getElementById('filter_year').value;
        const sem = document.getElementById('filter_sem').value;
        const grade = document.getElementById('filter_grade').value;

        try {
            const res = await fetch(`${API_URL}/reports?academic_year=${encodeURIComponent(year)}&semester=${encodeURIComponent(sem)}&grade=${encodeURIComponent(grade)}`);
            const data = await res.json();
            
            const tbody = document.querySelector('#reportTable tbody');
            if(tbody) tbody.innerHTML = ''; // Clear existing table rows

            const reportResultCard = document.getElementById('reportResultCard');
            const noDataMessage = document.getElementById('noDataMessage');

            if (data.length === 0) {
                if(reportResultCard) reportResultCard.style.display = 'none';
                if(noDataMessage) noDataMessage.style.display = 'block';
                return;
            }

            if(noDataMessage) noDataMessage.style.display = 'none';
            if(reportResultCard) {
                reportResultCard.style.display = 'block';
                document.getElementById('out_grade').innerText = grade;
                document.getElementById('out_year').innerText = year;
                document.getElementById('out_sem').innerText = sem === '1' ? 'I' : sem === '2' ? 'II' : 'III';
            }

            if(tbody) {
                data.forEach((row) => {
                    const tr = document.createElement('tr');
                    const avg = row.average_score ? parseFloat(row.average_score).toFixed(1) : '0.0';
                    const isPass = row.final_status === 'PASS';
                    
                    // Parse subject marks string
                    const scores = { maths: '-', english: '-', biology: '-', chemistry: '-', physics: '-' };
                    if (row.subject_marks) {
                        row.subject_marks.split(', ').forEach(part => {
                            const [sub, score] = part.split(':');
                            if (sub && score) {
                                scores[sub.trim().toLowerCase()] = score;
                            }
                        });
                    }
                    
                    const genderLetter = row.gender ? row.gender.charAt(0).toUpperCase() : '';

                    tr.innerHTML = `
                        <td style="font-weight: 600;">${row.full_name.toUpperCase()}</td>
                        <td>${genderLetter}</td>
                        <td>${row.enrollment_id}</td>
                        <td>${scores.maths}</td>
                        <td>${scores.english}</td>
                        <td>${scores.biology}</td>
                        <td>${scores.chemistry}</td>
                        <td>${scores.physics}</td>
                        <td><b>${row.total_score || 0}</b></td>
                        <td>${avg}</td>
                        <td>${row.student_rank}</td>
                        <td style="padding: 0; min-width: 80px; height: 100%;">
                            <div style="width: 100%; height: 100%; min-height: 48px; display: flex; align-items: center; justify-content: center; color: white; background-color: ${isPass ? '#10b981' : '#ef4444'}; font-weight: bold;">
                                ${row.final_status}
                            </div>
                        </td>
                    `;
                    tbody.appendChild(tr);
                });
            }
        } catch (err) {
            console.error("Filter request failed", err);
        }
    });
}
