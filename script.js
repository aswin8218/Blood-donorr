// --- Page Navigation Logic ---
const pages = document.querySelectorAll('.page');
const showPage = (pageId) => {
    pages.forEach(page => {
        page.classList.toggle('active', page.id === pageId);
    });
    window.scrollTo(0, 0);
};

document.getElementById('login-form').addEventListener('submit', (e) => { e.preventDefault(); showPage('main-page'); });
document.getElementById('go-to-register').addEventListener('click', () => showPage('register-page'));
document.getElementById('go-to-search').addEventListener('click', () => showPage('search-page'));
document.querySelectorAll('.back-to-main').forEach(button => button.addEventListener('click', () => showPage('main-page')));
document.getElementById('sign-out-btn').addEventListener('click', () => showPage('login-page'));

document.getElementById('go-to-view-all').addEventListener('click', () => {
    showPage('view-all-page');
    fetchAllDonors();
});


// The base URL for our backend API.
// IMPORTANT: Make sure your Node.js server is running on this port.
const API_BASE_URL = 'http://localhost:3000';

// --- Register Donor Logic ---
const addDonorForm = document.getElementById('add-donor-form');
const registerFormMessage = document.getElementById('register-form-message');

addDonorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // **FIX**: Changed keys to snake_case to match the database and server expectations.
    const donorData = {
        name: document.getElementById('donor-name').value,
        blood_group: document.getElementById('blood-group').value,
        phone_number: document.getElementById('phone-number').value,
        city: document.getElementById('city').value
    };

    try {
        const response = await fetch(`${API_BASE_URL}/api/donors`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(donorData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Server responded with an error');
        }

        const result = await response.json();
        showMessage(registerFormMessage, 'Registration successful! Thank you.', 'success');
        addDonorForm.reset();

    } catch (error) {
        console.error("Error adding donor:", error);
        showMessage(registerFormMessage, `Registration failed: ${error.message}`, 'error');
    }
});


// --- Search Donor Logic ---
const searchForm = document.getElementById('search-form');
const searchResultsList = document.getElementById('search-results-list');
const noResultsMessage = document.getElementById('no-results-message');
const searchLoader = document.getElementById('search-loader');

searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bloodGroup = document.getElementById('search-blood-group').value;
    const city = document.getElementById('search-city').value.trim();

    searchResultsList.innerHTML = '';
    noResultsMessage.classList.add('hidden');
    searchLoader.classList.remove('hidden');
    
    const queryParams = new URLSearchParams({ bloodGroup, city });
    const url = `${API_BASE_URL}/api/donors?${queryParams}`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch data from server');
        
        const donors = await response.json();
        renderSearchResults(donors);

    } catch(error) {
        console.error("Error searching for donors:", error);
        showMessageInResults("An error occurred during search.");
    } finally {
         searchLoader.classList.add('hidden');
    }
});


// --- View All Donors Logic ---
const viewAllList = document.getElementById('view-all-list');
const viewAllLoader = document.getElementById('view-all-loader');
const viewAllNoResults = document.getElementById('view-all-no-results');

async function fetchAllDonors() {
    viewAllList.innerHTML = '';
    viewAllNoResults.classList.add('hidden');
    viewAllLoader.classList.remove('hidden');

    try {
        const response = await fetch(`${API_BASE_URL}/api/donors/all`);
        if (!response.ok) {
            throw new Error('Could not fetch donor list from the server.');
        }
        const donors = await response.json();
        renderDonorList(donors);
    } catch (error) {
        console.error("Error fetching all donors:", error);
        viewAllList.innerHTML = `<p class="no-results text-error">${error.message}</p>`;
    } finally {
        viewAllLoader.classList.add('hidden');
    }
}

async function deleteDonor(donorId) {
    // A simple confirmation dialog. Note: confirm() may not work in all environments.
    if (!confirm('Are you sure you want to delete this donor record?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/donors/${donorId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to delete donor.');
        }
        
        // Refresh the list after successful deletion
        fetchAllDonors();

    } catch(error) {
        console.error('Error deleting donor:', error);
        alert(`Failed to delete donor: ${error.message}`);
    }
}


// --- Helper Functions to Render UI ---
function renderSearchResults(donors) {
    searchResultsList.innerHTML = '';
    if (donors.length === 0) {
        noResultsMessage.classList.remove('hidden');
    } else {
        donors.forEach(donor => {
            const card = document.createElement('div');
            card.className = 'result-card';
            const bloodDropColor = getBloodDropColor(donor.blood_group);
            card.innerHTML = `
                <div class="blood-drop ${bloodDropColor}">
                    <span>${donor.blood_group}</span>
                </div>
                <div class="result-card-info">
                    <h3>${donor.name}</h3>
                    <p>
                        <span><i class="fas fa-phone-alt"></i> ${donor.phone_number}</span>
                        <span><i class="fas fa-map-marker-alt"></i> ${donor.city}</span>
                    </p>
                </div>
            `;
            searchResultsList.appendChild(card);
        });
    }
}

function renderDonorList(donors) {
    viewAllList.innerHTML = '';
    if (donors.length === 0) {
        viewAllNoResults.classList.remove('hidden');
    } else {
        donors.forEach(donor => {
            const card = document.createElement('div');
            card.className = 'result-card';
            const bloodDropColor = getBloodDropColor(donor.blood_group);
            card.innerHTML = `
                <div class="blood-drop ${bloodDropColor}">
                     <span>${donor.blood_group}</span>
                </div>
                <div class="result-card-info">
                    <h3>${donor.name}</h3>
                    <p>
                        <span><i class="fas fa-phone-alt"></i> ${donor.phone_number}</span>
                        <span><i class="fas fa-map-marker-alt"></i> ${donor.city}</span>
                    </p>
                </div>
                <button class="btn btn-danger btn-delete" data-id="${donor.id}">
                    <i class="fas fa-trash-alt"></i>
                </button>
            `;
            viewAllList.appendChild(card);
        });

        // Add event listeners to the new delete buttons
        document.querySelectorAll('.btn-delete').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = e.currentTarget.dataset.id;
                deleteDonor(id);
            });
        });
    }
}


function showMessageInResults(message) {
    searchResultsList.innerHTML = `<p class="no-results text-error">${message}</p>`;
}

function showMessage(element, message, type) {
    element.textContent = message;
    element.className = `form-message ${type === 'success' ? 'text-success' : 'text-error'}`;
    setTimeout(() => { element.textContent = ''; }, 4000);
}

function getBloodDropColor(bloodGroup) {
    if (!bloodGroup) return 'bg-gray';
    if (bloodGroup.includes('A')) return 'bg-blue';
    if (bloodGroup.includes('B')) return 'bg-green';
    if (bloodGroup.includes('O')) return 'bg-red';
    if (bloodGroup.includes('AB')) return 'bg-purple';
    return 'bg-gray';
}

// Initialize the app by showing the login page first
showPage('login-page');

