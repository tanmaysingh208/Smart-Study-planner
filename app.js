/**
 * Smart Study Planner - Client-side Application Logic (JavaScript)
 * Fully replaces the Flask/Python backend with fast, reactive JavaScript
 */

(function () {
    'use strict';

    // --------------------------------------------------
    // STORAGE KEYS & DEFAULT DATA
    // --------------------------------------------------
    const STORAGE_KEY_PROFILE = 'ssp_student_profile';
    const STORAGE_KEY_SUBJECTS = 'ssp_subjects';
    const STORAGE_KEY_MARKS = 'ssp_marks';
    const STORAGE_KEY_PROGRESS = 'ssp_study_progress';

    const DEFAULT_PROFILE = {
        name: "Student",
        course: "BCA-MCA Integrated",
        roll_number: "2026BCA042",
        email: "student@example.com",
        mobile: "9876543210",
        college_name: "Institute of Technology & Science",
        semester: "5th Semester",
        academic_year: "2026-27",
        institution_type: "College"
    };

    const DEFAULT_SUBJECTS = [
        { id: 1, name: "Database Management Systems", code: "BCA501", created_at: "2026-11-01" },
        { id: 2, name: "Computer Networks", code: "BCA502", created_at: "2026-11-01" },
        { id: 3, name: "Java Programming", code: "BCA503", created_at: "2026-11-01" },
        { id: 4, name: "Web Technologies", code: "BCA504", created_at: "2026-11-01" }
    ];

    const DEFAULT_MARKS = [
        { id: 1, subject_id: 1, marks_obtained: 38, total_marks: 100, test_name: "Mid Term Exam", test_date: "2026-11-15" },
        { id: 2, subject_id: 2, marks_obtained: 74, total_marks: 100, test_name: "Mid Term Exam", test_date: "2026-11-16" },
        { id: 3, subject_id: 3, marks_obtained: 44, total_marks: 100, test_name: "Unit Test 1", test_date: "2026-11-18" },
        { id: 4, subject_id: 4, marks_obtained: 88, total_marks: 100, test_name: "Project Evaluation", test_date: "2026-11-20" }
    ];

    const DEFAULT_PROGRESS = [
        { id: 1, subject_id: 1, study_date: "2026-11-28", minutes_studied: 75 },
        { id: 2, subject_id: 3, study_date: "2026-11-29", minutes_studied: 60 },
        { id: 3, subject_id: 2, study_date: "2026-11-30", minutes_studied: 45 }
    ];

    // --------------------------------------------------
    // STATE DATA HELPERS
    // --------------------------------------------------
    function loadData(key, fallback) {
        try {
            const stored = localStorage.getItem(key);
            if (stored !== null) {
                return JSON.parse(stored);
            }
        } catch (e) {
            console.error('Error reading localStorage for key', key, e);
        }
        saveData(key, fallback);
        return JSON.parse(JSON.stringify(fallback));
    }

    function saveData(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.error('Error saving to localStorage for key', key, e);
        }
    }

    let profile = loadData(STORAGE_KEY_PROFILE, DEFAULT_PROFILE);
    let subjects = loadData(STORAGE_KEY_SUBJECTS, DEFAULT_SUBJECTS);
    let marks = loadData(STORAGE_KEY_MARKS, DEFAULT_MARKS);
    let studyProgress = loadData(STORAGE_KEY_PROGRESS, DEFAULT_PROGRESS);

    // --------------------------------------------------
    // CORE CALCULATION LOGIC (Matching Python backend)
    // --------------------------------------------------

    function getPerformance() {
        return subjects.map(subject => {
            const subjectMarks = marks.filter(m => Number(m.subject_id) === Number(subject.id));
            const totalTests = subjectMarks.length;
            const obtainedMarks = subjectMarks.reduce((sum, m) => sum + Number(m.marks_obtained || 0), 0);
            const maximumMarks = subjectMarks.reduce((sum, m) => sum + Number(m.total_marks || 0), 0);

            let percentage = 0;
            if (maximumMarks > 0) {
                percentage = Number(((obtainedMarks / maximumMarks) * 100).toFixed(2));
            }

            return {
                id: subject.id,
                name: subject.name,
                code: subject.code,
                total_tests: totalTests,
                obtained_marks: obtainedMarks,
                maximum_marks: maximumMarks,
                obtained: obtainedMarks,
                total: maximumMarks,
                percentage: percentage,
                average_percentage: percentage
            };
        }).sort((a, b) => a.name.localeCompare(b.name));
    }

    function detectWeakness(performance) {
        const weak = performance.filter(s => s.total_tests > 0 && s.percentage < 50);
        return weak.sort((a, b) => a.percentage - b.percentage);
    }

    function calculateOverallPercentage(performance) {
        const totalObtained = performance.reduce((sum, s) => sum + s.obtained_marks, 0);
        const totalMax = performance.reduce((sum, s) => sum + s.maximum_marks, 0);
        if (totalMax === 0) return 0;
        return Number(((totalObtained / totalMax) * 100).toFixed(2));
    }

    function getTimetable(weakSubjects, subjectsPerformance, institutionType) {
        // Collect sorted subjects by percentage
        const subjectData = subjectsPerformance.map(s => ({
            name: s.name,
            percentage: Number(s.percentage || 0)
        })).sort((a, b) => a.percentage - b.percentage);

        // Weakest first priority
        const firstSubject = subjectData[0] ? subjectData[0].name : "Main Subject";
        const secondSubject = subjectData[1] ? subjectData[1].name : firstSubject;
        const thirdSubject = subjectData[2] ? subjectData[2].name : firstSubject;
        const fourthSubject = subjectData[3] ? subjectData[3].name : (subjectData[0] ? subjectData[subjectData.length - 1].name : "Subject Practice");

        const isSchool = String(institutionType || "College").trim().toLowerCase() === "school";
        const timetable = [];

        if (isSchool) {
            timetable.push(
                { time: "6:00 AM - 7:00 AM", activity: "Wake Up, Freshen Up and Bathing", type: "routine" },
                { time: "7:00 AM - 7:30 AM", activity: "Breakfast and Personal Time", type: "routine" },
                { time: "7:30 AM - 8:00 AM", activity: "Getting Ready and Leaving for School", type: "routine" },
                { time: "8:00 AM - 2:00 PM", activity: "School Classes", type: "class" },
                { time: "2:00 PM - 3:00 PM", activity: "Return Home and Lunch", type: "routine" },
                { time: "3:00 PM - 5:00 PM", activity: "Rest and Personal Time", type: "routine" }
            );
        } else {
            timetable.push(
                { time: "6:00 AM - 7:30 AM", activity: "Wake Up, Freshen Up and Bathing", type: "routine" },
                { time: "7:30 AM - 8:00 AM", activity: "Getting Ready", type: "routine" },
                { time: "8:00 AM - 9:00 AM", activity: "Breakfast and Personal Time", type: "routine" },
                { time: "9:00 AM - 10:00 AM", activity: "Travel to College", type: "routine" },
                { time: "10:00 AM - 2:00 PM", activity: "College Classes", type: "class" },
                { time: "2:00 PM - 3:00 PM", activity: "Return Home", type: "routine" },
                { time: "3:00 PM - 3:45 PM", activity: "Lunch", type: "routine" },
                { time: "3:45 PM - 5:00 PM", activity: "Rest and Personal Time", type: "routine" }
            );
        }

        // Evening smart study schedule with weakness focus
        timetable.push(
            { time: "5:00 PM - 6:15 PM", activity: `${firstSubject} - Weakest Subject Focus`, type: "weak" },
            { time: "6:15 PM - 6:30 PM", activity: "Short Break", type: "break" },
            { time: "6:30 PM - 7:30 PM", activity: `${secondSubject} - Second Priority`, type: "study" },
            { time: "7:30 PM - 7:45 PM", activity: "Short Break", type: "break" },
            { time: "7:45 PM - 8:30 PM", activity: `${thirdSubject} - Subject Practice`, type: "study" },
            { time: "8:30 PM - 9:30 PM", activity: "Dinner and Family Time", type: "routine" },
            { time: "9:30 PM - 10:15 PM", activity: `${fourthSubject} - Deep Study & Problem Solving`, type: "study" },
            { time: "10:15 PM - 10:30 PM", activity: "Short Break", type: "break" },
            { time: "10:30 PM - 11:00 PM", activity: "Daily Revision & Notes Review", type: "revision" },
            { time: "11:00 PM", activity: "Sleep", type: "sleep" }
        );

        return timetable;
    }

    function getStudyHistory() {
        return studyProgress.map(p => {
            const sub = subjects.find(s => Number(s.id) === Number(p.subject_id));
            return {
                id: p.id,
                subject_id: p.subject_id,
                subject_name: sub ? sub.name : 'Unknown Subject',
                study_date: p.study_date,
                minutes_studied: Number(p.minutes_studied || 0)
            };
        }).sort((a, b) => {
            if (b.study_date !== a.study_date) {
                return b.study_date.localeCompare(a.study_date);
            }
            return b.id - a.id;
        });
    }

    function getTodayString() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    // --------------------------------------------------
    // TOAST NOTIFICATIONS
    // --------------------------------------------------
    function showToast(message, type = 'success') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${type === 'success' ? '✅' : '⚠️'}</span>
            <span class="toast-msg">${message}</span>
        `;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('toast-show');
        }, 10);

        setTimeout(() => {
            toast.classList.remove('toast-show');
            setTimeout(() => {
                if (toast.parentElement) toast.parentElement.removeChild(toast);
            }, 300);
        }, 3200);
    }

    // --------------------------------------------------
    // RENDER FUNCTIONS
    // --------------------------------------------------

    function renderAll() {
        const todayStr = getTodayString();
        const performance = getPerformance();
        const weakSubjects = detectWeakness(performance);
        const overallPercentage = calculateOverallPercentage(performance);
        const history = getStudyHistory();
        const totalMinutes = history.reduce((sum, h) => sum + h.minutes_studied, 0);
        const totalHours = (totalMinutes / 60).toFixed(2);
        const timetable = getTimetable(weakSubjects, performance, profile.institution_type);

        // 1. Sidebar Profile Mini
        const avatarInitial = (profile.name && profile.name.trim() ? profile.name.trim()[0] : 'S').toUpperCase();
        const profileAvatarEl = document.getElementById('profile-avatar-display');
        const profileNameEl = document.getElementById('profile-name-display');
        const profileCourseEl = document.getElementById('profile-course-display');

        if (profileAvatarEl) profileAvatarEl.textContent = avatarInitial;
        if (profileNameEl) profileNameEl.textContent = profile.name || 'Student';
        if (profileCourseEl) profileCourseEl.textContent = profile.course || 'Student';

        // 2. Top bar & Dashboard Welcome
        const topDateEl = document.getElementById('top-date-display');
        const welcomeNameEl = document.getElementById('welcome-name-display');
        if (topDateEl) topDateEl.textContent = `📅 ${todayStr}`;
        if (welcomeNameEl) welcomeNameEl.textContent = profile.name || 'Student';

        // 3. Stats Grid
        const statSubjectsEl = document.getElementById('stat-total-subjects');
        const statMarksEl = document.getElementById('stat-marks-entries');
        const statWeakEl = document.getElementById('stat-weak-subjects');
        const statOverallEl = document.getElementById('stat-overall-percentage');

        if (statSubjectsEl) statSubjectsEl.textContent = subjects.length;
        if (statMarksEl) statMarksEl.textContent = marks.length;
        if (statWeakEl) statWeakEl.textContent = weakSubjects.length;
        if (statOverallEl) statOverallEl.textContent = `${overallPercentage}%`;

        // 4. Student Details Form values
        const formFields = ['name', 'course', 'roll_number', 'email', 'mobile', 'college_name', 'semester', 'academic_year', 'institution_type'];
        formFields.forEach(field => {
            const input = document.getElementById(`profile-input-${field}`);
            if (input) {
                input.value = profile[field] || '';
            }
        });

        // 5. Subject Select Dropdowns in Marks & Progress forms
        const markSubSelect = document.getElementById('marks-subject-select');
        const progSubSelect = document.getElementById('progress-subject-select');

        const populateSelect = (selectEl) => {
            if (!selectEl) return;
            const currentVal = selectEl.value;
            selectEl.innerHTML = '<option value="">Select Subject</option>';
            subjects.forEach(sub => {
                const opt = document.createElement('option');
                opt.value = sub.id;
                opt.textContent = sub.code ? `${sub.name} (${sub.code})` : sub.name;
                if (String(sub.id) === String(currentVal)) {
                    opt.selected = true;
                }
                selectEl.appendChild(opt);
            });
        };
        populateSelect(markSubSelect);
        populateSelect(progSubSelect);

        // 6. Subjects List
        const subjectsListContainer = document.getElementById('subjects-list-container');
        if (subjectsListContainer) {
            if (subjects.length === 0) {
                subjectsListContainer.innerHTML = '<div class="empty-state">No subjects added yet.</div>';
            } else {
                subjectsListContainer.innerHTML = `
                    <div class="subject-list">
                        ${subjects.map(sub => `
                            <div class="subject-item">
                                <div>
                                    <strong>${escapeHtml(sub.name)}</strong>
                                    <span>${escapeHtml(sub.code || 'No Code')}</span>
                                </div>
                                <button type="button" class="delete-btn btn-delete-subject" data-id="${sub.id}">
                                    Delete
                                </button>
                            </div>
                        `).join('')}
                    </div>
                `;
            }
        }

        // 7. Marks History Table
        const marksTbody = document.getElementById('marks-table-body');
        const marksEmpty = document.getElementById('marks-empty-state');
        const marksTableWrapper = document.getElementById('marks-table-wrapper');

        if (marks.length === 0) {
            if (marksTableWrapper) marksTableWrapper.style.display = 'none';
            if (marksEmpty) marksEmpty.style.display = 'block';
        } else {
            if (marksTableWrapper) marksTableWrapper.style.display = 'block';
            if (marksEmpty) marksEmpty.style.display = 'none';
            if (marksTbody) {
                marksTbody.innerHTML = marks.slice().sort((a, b) => (b.test_date || '').localeCompare(a.test_date || '') || b.id - a.id).map(m => {
                    const sub = subjects.find(s => Number(s.id) === Number(m.subject_id));
                    const subName = sub ? sub.name : 'Unknown';
                    const pct = m.total_marks > 0 ? ((m.marks_obtained / m.total_marks) * 100).toFixed(2) : '0';
                    return `
                        <tr>
                            <td><strong>${escapeHtml(subName)}</strong></td>
                            <td>${escapeHtml(m.test_name || 'Test')}</td>
                            <td>${m.marks_obtained} / ${m.total_marks}</td>
                            <td><span class="badge ${Number(pct) < 50 ? 'badge-danger' : 'badge-success'}">${pct}%</span></td>
                            <td>${escapeHtml(m.test_date || '')}</td>
                            <td>
                                <button type="button" class="delete-btn btn-delete-mark" data-id="${m.id}">
                                    Delete
                                </button>
                            </td>
                        </tr>
                    `;
                }).join('');
            }
        }

        // 8. Weakness Detection Section
        const weaknessContainer = document.getElementById('weakness-section-content');
        if (weaknessContainer) {
            if (weakSubjects.length > 0) {
                weaknessContainer.innerHTML = `
                    <div class="weak-grid">
                        ${weakSubjects.map(sub => `
                            <div class="weak-card">
                                <div class="weak-icon">⚠️</div>
                                <div>
                                    <h3>${escapeHtml(sub.name)}</h3>
                                    <strong>${sub.percentage}%</strong>
                                    <p>Needs improvement (${sub.obtained_marks}/${sub.maximum_marks} marks)</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            } else {
                weaknessContainer.innerHTML = `
                    <div class="success-box">
                        <strong>🎉 No weak subjects detected.</strong>
                        <p>Keep maintaining your performance. All tested subjects are at or above 50%!</p>
                    </div>
                `;
            }
        }

        // 9. Smart Timetable
        const timetableListContainer = document.getElementById('timetable-list-container');
        if (timetableListContainer) {
            timetableListContainer.innerHTML = timetable.map(item => `
                <div class="timetable-row ${item.type}">
                    <div class="timetable-time">${escapeHtml(item.time)}</div>
                    <div class="timetable-activity">${escapeHtml(item.activity)}</div>
                </div>
            `).join('');
        }

        // 10. Study Progress Summary & Table
        const totalMinutesDisplay = document.getElementById('total-study-minutes-display');
        const totalHoursDisplay = document.getElementById('total-study-hours-display');
        if (totalMinutesDisplay) totalMinutesDisplay.textContent = `${totalMinutes} minutes`;
        if (totalHoursDisplay) totalHoursDisplay.textContent = `(${totalHours} hrs)`;

        const progressTbody = document.getElementById('progress-table-body');
        const progressEmpty = document.getElementById('progress-empty-state');
        const progressTableWrapper = document.getElementById('progress-table-wrapper');

        if (history.length === 0) {
            if (progressTableWrapper) progressTableWrapper.style.display = 'none';
            if (progressEmpty) progressEmpty.style.display = 'block';
        } else {
            if (progressTableWrapper) progressTableWrapper.style.display = 'block';
            if (progressEmpty) progressEmpty.style.display = 'none';
            if (progressTbody) {
                progressTbody.innerHTML = history.map(item => `
                    <tr>
                        <td><strong>${escapeHtml(item.subject_name)}</strong></td>
                        <td>${escapeHtml(item.study_date)}</td>
                        <td>${item.minutes_studied} min</td>
                        <td>
                            <button type="button" class="delete-btn btn-delete-progress" data-id="${item.id}">
                                Delete
                            </button>
                        </td>
                    </tr>
                `).join('');
            }
        }

        // 11. Reports & Analytics
        const reportsGrid = document.getElementById('reports-grid-container');
        if (reportsGrid) {
            if (performance.length === 0) {
                reportsGrid.innerHTML = '<div class="empty-state">Add subjects and marks to see your reports.</div>';
            } else {
                reportsGrid.innerHTML = performance.map(sub => `
                    <div class="report-card">
                        <div class="report-top">
                            <h3>${escapeHtml(sub.name)}</h3>
                            <strong style="color: ${sub.percentage < 50 ? '#dc2626' : '#2563eb'}">${sub.percentage}%</strong>
                        </div>
                        <div class="progress-bar">
                            <progress class="progress-fill" value="${sub.percentage}" max="100">
                                ${sub.percentage}%
                            </progress>
                        </div>
                        <p>${sub.obtained_marks} / ${sub.maximum_marks} marks total • ${sub.total_tests} test(s) logged</p>
                    </div>
                `).join('');
            }
        }

        // Set default dates on date inputs
        const markDateInput = document.getElementById('marks-date-input');
        if (markDateInput && !markDateInput.value) markDateInput.value = todayStr;

        const progDateInput = document.getElementById('progress-date-input');
        if (progDateInput && !progDateInput.value) progDateInput.value = todayStr;
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // --------------------------------------------------
    // EVENT LISTENERS & FORM HANDLERS
    // --------------------------------------------------

    function setupEventListeners() {
        // Save Profile Form
        const profileForm = document.getElementById('form-profile');
        if (profileForm) {
            profileForm.addEventListener('submit', function (e) {
                e.preventDefault();
                profile = {
                    name: (document.getElementById('profile-input-name').value || '').trim(),
                    course: (document.getElementById('profile-input-course').value || '').trim(),
                    roll_number: (document.getElementById('profile-input-roll_number').value || '').trim(),
                    email: (document.getElementById('profile-input-email').value || '').trim(),
                    mobile: (document.getElementById('profile-input-mobile').value || '').trim(),
                    college_name: (document.getElementById('profile-input-college_name').value || '').trim(),
                    semester: (document.getElementById('profile-input-semester').value || '').trim(),
                    academic_year: (document.getElementById('profile-input-academic_year').value || '').trim(),
                    institution_type: (document.getElementById('profile-input-institution_type').value || 'College').trim()
                };
                saveData(STORAGE_KEY_PROFILE, profile);
                renderAll();
                showToast("Student profile updated successfully.", "success");
            });
        }

        // Add Subject Form
        const subjectForm = document.getElementById('form-add-subject');
        if (subjectForm) {
            subjectForm.addEventListener('submit', function (e) {
                e.preventDefault();
                const nameInput = document.getElementById('subject-name-input');
                const codeInput = document.getElementById('subject-code-input');

                const name = (nameInput.value || '').trim();
                const code = (codeInput.value || '').trim();

                if (!name) {
                    showToast("Please enter a subject name.", "error");
                    return;
                }

                // Check duplicate
                const exists = subjects.some(s => s.name.trim().toLowerCase() === name.toLowerCase());
                if (exists) {
                    showToast("This subject already exists.", "error");
                    return;
                }

                const newId = subjects.length > 0 ? Math.max(...subjects.map(s => Number(s.id) || 0)) + 1 : 1;
                subjects.push({
                    id: newId,
                    name: name,
                    code: code,
                    created_at: getTodayString()
                });

                saveData(STORAGE_KEY_SUBJECTS, subjects);
                nameInput.value = '';
                codeInput.value = '';
                renderAll();
                showToast("Subject added successfully.", "success");
            });
        }

        // Delete Subject (Delegated click)
        const subjectsContainer = document.getElementById('subjects-list-container');
        if (subjectsContainer) {
            subjectsContainer.addEventListener('click', function (e) {
                const btn = e.target.closest('.btn-delete-subject');
                if (!btn) return;
                const subjectId = Number(btn.dataset.id);
                const sub = subjects.find(s => s.id === subjectId);
                const subName = sub ? sub.name : 'this subject';

                if (confirm(`Are you sure you want to delete "${subName}"? All its marks and study records will also be removed.`)) {
                    subjects = subjects.filter(s => s.id !== subjectId);
                    marks = marks.filter(m => Number(m.subject_id) !== subjectId);
                    studyProgress = studyProgress.filter(p => Number(p.subject_id) !== subjectId);

                    saveData(STORAGE_KEY_SUBJECTS, subjects);
                    saveData(STORAGE_KEY_MARKS, marks);
                    saveData(STORAGE_KEY_PROGRESS, studyProgress);

                    renderAll();
                    showToast("Subject deleted successfully.", "success");
                }
            });
        }

        // Add Marks Form
        const markForm = document.getElementById('form-add-mark');
        if (markForm) {
            markForm.addEventListener('submit', function (e) {
                e.preventDefault();
                const subjectId = Number(document.getElementById('marks-subject-select').value);
                const testName = (document.getElementById('marks-test-name').value || '').trim();
                const marksObtained = parseFloat(document.getElementById('marks-obtained-input').value);
                const totalMarks = parseFloat(document.getElementById('marks-total-input').value);
                const testDate = document.getElementById('marks-date-input').value || getTodayString();

                if (!subjectId) {
                    showToast("Please select a subject.", "error");
                    return;
                }
                if (isNaN(marksObtained) || isNaN(totalMarks) || totalMarks <= 0 || marksObtained < 0 || marksObtained > totalMarks) {
                    showToast("Marks obtained must be between 0 and total marks.", "error");
                    return;
                }

                // Check duplicate test entry for same subject and date
                const duplicate = marks.some(m =>
                    Number(m.subject_id) === subjectId &&
                    m.test_name.trim().toLowerCase() === testName.toLowerCase() &&
                    m.test_date === testDate
                );
                if (duplicate) {
                    showToast("This test entry already exists for this subject on this date.", "error");
                    return;
                }

                const newId = marks.length > 0 ? Math.max(...marks.map(m => Number(m.id) || 0)) + 1 : 1;
                marks.push({
                    id: newId,
                    subject_id: subjectId,
                    marks_obtained: marksObtained,
                    total_marks: totalMarks,
                    test_name: testName,
                    test_date: testDate
                });

                saveData(STORAGE_KEY_MARKS, marks);
                document.getElementById('marks-test-name').value = '';
                document.getElementById('marks-obtained-input').value = '';
                document.getElementById('marks-total-input').value = '';
                renderAll();
                showToast("Marks added successfully.", "success");
            });
        }

        // Delete Mark (Delegated)
        const marksTbody = document.getElementById('marks-table-body');
        if (marksTbody) {
            marksTbody.addEventListener('click', function (e) {
                const btn = e.target.closest('.btn-delete-mark');
                if (!btn) return;
                const markId = Number(btn.dataset.id);

                if (confirm("Are you sure you want to delete this marks entry?")) {
                    marks = marks.filter(m => m.id !== markId);
                    saveData(STORAGE_KEY_MARKS, marks);
                    renderAll();
                    showToast("Marks record deleted successfully.", "success");
                }
            });
        }

        // Add Progress Form
        const progressForm = document.getElementById('form-add-progress');
        if (progressForm) {
            progressForm.addEventListener('submit', function (e) {
                e.preventDefault();
                const subjectId = Number(document.getElementById('progress-subject-select').value);
                const studyDate = document.getElementById('progress-date-input').value || getTodayString();
                const minutesStudied = parseInt(document.getElementById('progress-minutes-input').value, 10);

                if (!subjectId) {
                    showToast("Please select a subject.", "error");
                    return;
                }
                if (isNaN(minutesStudied) || minutesStudied <= 0) {
                    showToast("Study time must be greater than zero.", "error");
                    return;
                }

                const newId = studyProgress.length > 0 ? Math.max(...studyProgress.map(p => Number(p.id) || 0)) + 1 : 1;
                studyProgress.push({
                    id: newId,
                    subject_id: subjectId,
                    study_date: studyDate,
                    minutes_studied: minutesStudied
                });

                saveData(STORAGE_KEY_PROGRESS, studyProgress);
                document.getElementById('progress-minutes-input').value = '';
                renderAll();
                showToast("Study progress added successfully.", "success");
            });
        }

        // Delete Progress (Delegated)
        const progressTbody = document.getElementById('progress-table-body');
        if (progressTbody) {
            progressTbody.addEventListener('click', function (e) {
                const btn = e.target.closest('.btn-delete-progress');
                if (!btn) return;
                const progressId = Number(btn.dataset.id);

                if (confirm("Are you sure you want to delete this study progress record?")) {
                    studyProgress = studyProgress.filter(p => p.id !== progressId);
                    saveData(STORAGE_KEY_PROGRESS, studyProgress);
                    renderAll();
                    showToast("Study progress deleted successfully.", "success");
                }
            });
        }

        // Clear Academic Data
        const clearDataBtn = document.getElementById('btn-clear-academic-data');
        if (clearDataBtn) {
            clearDataBtn.addEventListener('click', function (e) {
                e.preventDefault();
                if (confirm("⚠️ Are you sure you want to clear ALL academic data (subjects, marks, study progress)? Your student profile details will remain preserved.")) {
                    subjects = [];
                    marks = [];
                    studyProgress = [];

                    saveData(STORAGE_KEY_SUBJECTS, subjects);
                    saveData(STORAGE_KEY_MARKS, marks);
                    saveData(STORAGE_KEY_PROGRESS, studyProgress);

                    renderAll();
                    showToast("Academic data cleared successfully.", "success");
                }
            });
        }

        // Reset to Default Sample Data (convenience feature)
        const resetSampleBtn = document.getElementById('btn-load-sample-data');
        if (resetSampleBtn) {
            resetSampleBtn.addEventListener('click', function (e) {
                e.preventDefault();
                if (confirm("Reset to sample student data with subjects, test scores, and study records?")) {
                    profile = JSON.parse(JSON.stringify(DEFAULT_PROFILE));
                    subjects = JSON.parse(JSON.stringify(DEFAULT_SUBJECTS));
                    marks = JSON.parse(JSON.stringify(DEFAULT_MARKS));
                    studyProgress = JSON.parse(JSON.stringify(DEFAULT_PROGRESS));

                    saveData(STORAGE_KEY_PROFILE, profile);
                    saveData(STORAGE_KEY_SUBJECTS, subjects);
                    saveData(STORAGE_KEY_MARKS, marks);
                    saveData(STORAGE_KEY_PROGRESS, studyProgress);

                    renderAll();
                    showToast("Sample data loaded successfully.", "success");
                }
            });
        }

        // Active sidebar navigation styling on scroll/click
        const navLinks = document.querySelectorAll('.sidebar-nav a');
        navLinks.forEach(link => {
            link.addEventListener('click', function () {
                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
            });
        });
    }

    // --------------------------------------------------
    // INITIALIZATION
    // --------------------------------------------------
    document.addEventListener('DOMContentLoaded', () => {
        renderAll();
        setupEventListeners();
    });

    // Make global for debugging if needed
    window.StudyPlanner = {
        getProfile: () => profile,
        getSubjects: () => subjects,
        getMarks: () => marks,
        getProgress: () => studyProgress,
        render: renderAll
    };

})();
