// State Management
let scenes = JSON.parse(localStorage.getItem('scenes')) || [];
const MAX_CAST_MEMBERS = 10;
let currentCast = [];

// DOM Elements
const sceneForm = document.getElementById('sceneForm');
const castInput = document.getElementById('castInput');
const castTags = document.getElementById('castTags');
const addCastBtn = document.getElementById('addCastBtn');
const masterTableBody = document.querySelector('#masterTable tbody');
const locationBreakdownContainer = document.getElementById('locationBreakdownContainer');
const clearAllBtn = document.getElementById('clearAllData');
const clearFormBtn = document.getElementById('clearFormBtn');
const toast = document.getElementById('toast');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderMainTable();
    renderLocationBreakdowns();
    updateSuggestions();
});

// Event Listeners
addCastBtn.addEventListener('click', addCastMember);
castInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        addCastMember();
    }
});

sceneForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addScene();
});

clearFormBtn.addEventListener('click', resetForm);
clearAllBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to delete all data? This cannot be undone.')) {
        scenes = [];
        saveData();
        renderMainTable();
        renderLocationBreakdowns();
        updateSuggestions();
        showToast('All data cleared');
    }
});

document.getElementById('downloadMasterPdf').addEventListener('click', generateMasterPDF);
document.getElementById('downloadAllBreakdowns').addEventListener('click', generateBreakdownPDF);

// Functions

function addCastMember() {
    const name = castInput.value.trim();
    if (!name) return;

    if (currentCast.length >= MAX_CAST_MEMBERS) {
        showToast('Maximum 10 cast members allowed', true);
        return;
    }

    if (currentCast.includes(name)) {
        showToast('Cast member already added', true);
        return;
    }

    currentCast.push(name);
    renderCastTags();
    castInput.value = '';
    castInput.focus();
}

function removeCastMember(name) {
    currentCast = currentCast.filter(c => c !== name);
    renderCastTags();
}

function renderCastTags() {
    castTags.innerHTML = '';

    if (currentCast.length === 0) {
        castTags.innerHTML = '<span class="empty-cast-msg">No cast added yet</span>';
        return;
    }

    currentCast.forEach(member => {
        const tag = document.createElement('div');
        tag.className = 'cast-tag';
        tag.innerHTML = `
            ${member}
            <i class="fa-solid fa-times" onclick="removeCastMember('${member.replace(/'/g, "\\'")}')"></i>
        `;
        castTags.appendChild(tag);
    });
}

function addScene() {
    const sceneNo = document.getElementById('sceneNo').value.trim();
    const location = document.getElementById('location').value.trim();
    const dayNight = document.getElementById('dayNight').value;

    if (!sceneNo || !location) {
        showToast('Please fill in all required fields', true);
        return;
    }

    const newScene = {
        id: Date.now(),
        sceneNo,
        location,
        dayNight,
        cast: [...currentCast]
    };

    scenes.push(newScene);
    saveData();

    // Update UI
    renderMainTable();
    renderLocationBreakdowns();
    updateSuggestions();

    // Reset Form
    resetForm();
    showToast('Scene added successfully');
}

function resetForm() {
    sceneForm.reset();
    currentCast = [];
    renderCastTags();
    document.getElementById('sceneNo').focus();
}

function deleteScene(id) {
    if (confirm('Delete this scene?')) {
        scenes = scenes.filter(s => s.id !== id);
        saveData();
        renderMainTable();
        renderLocationBreakdowns();
        updateSuggestions();
        showToast('Scene deleted');
    }
}

function saveData() {
    localStorage.setItem('scenes', JSON.stringify(scenes));
}

function renderMainTable() {
    masterTableBody.innerHTML = '';
    const emptyMsg = document.getElementById('emptyMasterMsg');

    if (scenes.length === 0) {
        emptyMsg.style.display = 'block';
        return;
    }
    emptyMsg.style.display = 'none';

    // Sort by entered order (or could be Scene No if numeric)
    scenes.forEach((scene, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${scene.sceneNo}</td>
            <td>${scene.location}</td>
            <td><span class="badge ${scene.dayNight.toLowerCase()}">${scene.dayNight}</span></td>
            <td>${scene.cast.join(', ')}</td>
            <td>
                <button class="btn-danger" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;" onclick="deleteScene(${scene.id})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        masterTableBody.appendChild(row);
    });
}

function renderLocationBreakdowns() {
    locationBreakdownContainer.innerHTML = '';

    if (scenes.length === 0) {
        locationBreakdownContainer.innerHTML = '<div class="empty-table-msg">Add scenes to see location breakdowns here.</div>';
        return;
    }

    // Group scenes by location
    const grouped = scenes.reduce((acc, scene) => {
        const loc = scene.location;
        if (!acc[loc]) acc[loc] = [];
        acc[loc].push(scene);
        return acc;
    }, {});

    Object.keys(grouped).forEach(location => {
        const locationScenes = grouped[location];

        const card = document.createElement('div');
        card.className = 'glass-panel breakdown-card'; // Reusing glass-panel styles but simpler

        let tableRows = locationScenes.map(scene => `
            <tr>
                <td>${scene.sceneNo}</td>
                <td>${scene.dayNight}</td>
                <td>${scene.cast.join(', ')}</td>
            </tr>
        `).join('');

        card.innerHTML = `
            <div class="breakdown-header">
                <h3><i class="fa-solid fa-map-pin"></i> ${location}</h3>
                <span class="scene-count">${locationScenes.length} Scene(s)</span>
            </div>
            <div class="table-responsive">
                <table>
                    <thead>
                        <tr>
                            <th width="15%">Scene No</th>
                            <th width="20%">Day/Night</th>
                            <th>Cast</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                </table>
            </div>
        `;
        locationBreakdownContainer.appendChild(card);
    });
}

function updateSuggestions() {
    const locations = [...new Set(scenes.map(s => s.location))];
    const castMembers = [...new Set(scenes.flatMap(s => s.cast))];

    const locList = document.getElementById('locationSuggestions');
    const castList = document.getElementById('castSuggestions');

    locList.innerHTML = locations.map(l => `<option value="${l}">`).join('');
    castList.innerHTML = castMembers.map(c => `<option value="${c}">`).join('');
}

function showToast(msg, isError = false) {
    toast.textContent = msg;
    toast.style.background = isError ? '#ff7675' : '#333';
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// PDF Generation using html2pdf
async function generateMasterPDF() {
    // Create a wrapper for better PDF styling
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
        <h2 style="text-align:center; color: #6c5ce7; margin-bottom: 20px;">Master Production Schedule</h2>
        <p style="text-align:center; margin-bottom: 20px;">Generated on: ${new Date().toLocaleDateString()}</p>
        <style>
            .pdf-container { font-family: 'Outfit', sans-serif; padding: 20px; background: white; color: black; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; color: black; }
            th { background-color: #f2f2f2; color: #333; font-weight: bold; }
            tr { page-break-inside: avoid; }
        </style>
    `;
    wrapper.className = 'pdf-container';

    const tableClone = document.getElementById('masterTable').cloneNode(true);

    // Remove delete buttons from clone
    tableClone.querySelectorAll('button').forEach(btn => btn.remove());
    tableClone.querySelectorAll('th:last-child, td:last-child').forEach(el => el.remove());

    wrapper.appendChild(tableClone);

    // CRITICAL FIX: Append to body so html2canvas can see it
    wrapper.style.position = 'fixed'; // Use fixed to ensure it's in viewport but hidden
    wrapper.style.left = '-10000px';
    wrapper.style.top = '0';
    wrapper.style.zIndex = '-9999';
    wrapper.style.width = '800px';
    wrapper.style.background = 'white'; // Explicit background
    document.body.appendChild(wrapper);

    const opt = {
        margin: 0.5,
        filename: 'master_schedule.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    };

    try {
        await html2pdf().set(opt).from(wrapper).save();
        showToast('PDF Downloaded Successfully');
    } catch (err) {
        console.error(err);
        showToast('Error generating PDF', true);
    } finally {
        // Delay removal slightly to ensure capture is done
        setTimeout(() => document.body.removeChild(wrapper), 1000);
    }
}

async function generateBreakdownPDF() {
    if (scenes.length === 0) {
        showToast('No data to generate PDF', true);
        return;
    }

    // Create wrapper
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
        <h2 style="text-align:center; color: #6c5ce7; margin-bottom: 20px;">Location Breakdowns</h2>
        <p style="text-align:center; margin-bottom: 20px;">Generated on: ${new Date().toLocaleDateString()}</p>
        <style>
            .pdf-container { font-family: 'Outfit', sans-serif; padding: 20px; background: white; color: black; }
            .breakdown-card { margin-bottom: 20px; border: 1px solid #ddd; padding: 15px; border-radius: 8px; page-break-inside: avoid; }
            .breakdown-header { border-bottom: 2px solid #6c5ce7; margin-bottom: 10px; padding-bottom: 5px; }
            h3 { color: #333; margin: 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; color: black; }
            th { background-color: #f2f2f2; color: #333; font-weight: bold; }
            tr { page-break-inside: avoid; }
        </style>
    `;
    wrapper.className = 'pdf-container';

    const breakdownContent = document.createElement('div');

    // Group scenes logic again to ensure clean data
    const grouped = scenes.reduce((acc, scene) => {
        const loc = scene.location;
        if (!acc[loc]) acc[loc] = [];
        acc[loc].push(scene);
        return acc;
    }, {});

    Object.keys(grouped).forEach(location => {
        const locationScenes = grouped[location];
        const card = document.createElement('div');
        card.className = 'breakdown-card';
        card.innerHTML = `
            <div class="breakdown-header">
                <h3>${location} (${locationScenes.length} Scenes)</h3>
            </div>
            <table>
                <thead>
                    <tr>
                        <th width="15%">Scene No</th>
                        <th width="20%">Day/Night</th>
                        <th>Cast</th>
                    </tr>
                </thead>
                <tbody>
                    ${locationScenes.map(s => `
                        <tr>
                            <td>${s.sceneNo}</td>
                            <td>${s.dayNight}</td>
                            <td>${s.cast.join(', ')}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        breakdownContent.appendChild(card);
    });

    wrapper.appendChild(breakdownContent);

    // CRITICAL FIX: Append to body so html2canvas can see it
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-10000px';
    wrapper.style.top = '0';
    wrapper.style.zIndex = '-9999';
    wrapper.style.width = '800px';
    wrapper.style.background = 'white';
    document.body.appendChild(wrapper);

    const opt = {
        margin: 0.5,
        filename: 'location_breakdowns.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    };

    try {
        await html2pdf().set(opt).from(wrapper).save();
        showToast('PDF Downloaded Successfully');
    } catch (err) {
        console.error(err);
        showToast('Error generating PDF', true);
    } finally {
        setTimeout(() => document.body.removeChild(wrapper), 1000);
    }
}
