// ==========================================
// CONFIGURATION - Update these post-deploy
// ==========================================
const API_URL = 'http://chat-backend-env.eba-mtrpmehg.us-east-1.elasticbeanstalk.com/api'; // Zmień po wdrożeniu na rzeczywisty URL środowiska Backend EB np: http://chat-backend-env....elasticbeanstalk.com/api
const USER_POOL_ID = 'us-east-1_hBnx73VKk';                 // Zmień na rzeczywiste ID User Pool (CloudFormation / Terraform output)
const CLIENT_ID = '1f18c9kulhjin3i8lfm7kkv8kd';             // Zmień na rzeczywiste ID App Client
const REGION = 'us-east-1';                                 // Zmień w razie innej lokalizacji

// ==========================================
// COGNITO SETUP
// ==========================================
const poolData = {
    UserPoolId: USER_POOL_ID,
    ClientId: CLIENT_ID
};
const userPool = new AmazonCognitoIdentity.CognitoUserPool(poolData);
let cognitoUser = null;
let currentToken = null;

// ==========================================
// DOM ELEMENTS
// ==========================================
const authContainer = document.getElementById('auth-container');
const appContainer = document.getElementById('app-container');
const loginSection = document.getElementById('login-section');
const registerSection = document.getElementById('register-section');
const confirmSection = document.getElementById('confirm-section');

// Toggles
document.getElementById('show-register').addEventListener('click', (e) => { e.preventDefault(); toggleAuthView('register'); });
document.getElementById('show-login').addEventListener('click', (e) => { e.preventDefault(); toggleAuthView('login'); });

function toggleAuthView(view) {
    loginSection.classList.add('hidden');
    registerSection.classList.add('hidden');
    confirmSection.classList.add('hidden');
    if (view === 'login') loginSection.classList.remove('hidden');
    if (view === 'register') registerSection.classList.remove('hidden');
    if (view === 'confirm') confirmSection.classList.remove('hidden');
}

// ==========================================
// AUTHENTICATION LOGIC
// ==========================================
document.getElementById('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;

    const attributeList = [new AmazonCognitoIdentity.CognitoUserAttribute({ Name: 'email', Value: email })];

    userPool.signUp(email, password, attributeList, null, (err, result) => {
        if (err) return alert(err.message || JSON.stringify(err));
        cognitoUser = result.user;
        alert('Registration successful! Please check your email for the verification code.');
        toggleAuthView('confirm');
    });
});

document.getElementById('confirm-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('confirm-code').value;
    
    if (!cognitoUser) return alert('No user context found. Please register or login again.');
    
    cognitoUser.confirmRegistration(code, true, (err, result) => {
        if (err) return alert(err.message || JSON.stringify(err));
        alert('Account verified! You can now log in.');
        toggleAuthView('login');
    });
});

document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    const authDetails = new AmazonCognitoIdentity.AuthenticationDetails({ Username: email, Password: password });
    cognitoUser = new AmazonCognitoIdentity.CognitoUser({ Username: email, Pool: userPool });

    cognitoUser.authenticateUser(authDetails, {
        onSuccess: (result) => {
            // Używamy IdToken (lub AccessToken - ten zawiera sub i weryfikowany jest w cognito_auth.py przez PyJWT)
            currentToken = result.getIdToken().getJwtToken();
            showApp();
        },
        onFailure: (err) => {
            alert(err.message || JSON.stringify(err));
        }
    });
});

document.getElementById('logout-btn').addEventListener('click', () => {
    if (cognitoUser) cognitoUser.signOut();
    currentToken = null;
    authContainer.classList.remove('hidden');
    appContainer.classList.add('hidden');
});

function showApp() {
    authContainer.classList.add('hidden');
    appContainer.classList.remove('hidden');
    loadMessages();
    loadMedia();
}

// Auto-login check (Session restore)
const currentUser = userPool.getCurrentUser();
if (currentUser) {
    currentUser.getSession((err, session) => {
        if (err) return;
        if (session.isValid()) {
            currentToken = session.getIdToken().getJwtToken();
            cognitoUser = currentUser;
            showApp();
        }
    });
}

// ==========================================
// API COMMUNICATION 
// ==========================================
const messagesList = document.getElementById('messages-list');
const mediaList = document.getElementById('media-list');

function fetchWithAuth(endpoint, options = {}) {
    if (!options.headers) options.headers = {};
    if (!(options.body instanceof FormData)) {
        options.headers['Content-Type'] = 'application/json';
    }
    options.headers['Authorization'] = `Bearer ${currentToken}`;
    
    return fetch(`${API_URL}${endpoint}`, options).then(res => {
        if (res.status === 401 || res.status === 403) {
            alert("Session expired. Please log in again.");
            document.getElementById('logout-btn').click();
            throw new Error("Unauthorized");
        }
        return res.json();
    });
}

// MESSAGES
function loadMessages() {
    fetchWithAuth('/messages/')
        .then(data => {
            messagesList.innerHTML = '';
            data.forEach(msg => {
                const div = document.createElement('div');
                div.className = 'message-item';
                div.innerHTML = `
                    <div class="message-author">User: ${msg.author_sub.substring(0,8)}... at ${new Date(msg.created_at).toLocaleString()}</div>
                    <div class="message-content">${escapeHTML(msg.content)}</div>
                `;
                messagesList.appendChild(div);
            });
        })
        .catch(console.error);
}

document.getElementById('message-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('message-input');
    const content = input.value;

    fetchWithAuth('/messages/', {
        method: 'POST',
        body: JSON.stringify({ content })
    }).then(() => {
        input.value = '';
        loadMessages();
    }).catch(console.error);
});

// MEDIA
function loadMedia() {
    fetchWithAuth('/media/')
        .then(data => {
            mediaList.innerHTML = '';
            data.forEach(item => {
                const div = document.createElement('div');
                div.className = 'media-item';
                div.innerHTML = `<div class="message-author">User: ${item.author_sub.substring(0,8)}...</div>`;
                
                // Jeśli mamy poprawny presigned_url
                if (item.presigned_url) {
                    const ext = item.filename ? item.filename.split('.').pop().toLowerCase() : '';
                    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) {
                        div.innerHTML += `<img src="${item.presigned_url}" alt="${item.filename}" style="max-width: 100%; display: block; margin-bottom: 10px;">`;
                        div.innerHTML += `<a href="${item.presigned_url}" target="_blank" class="download-link">Otwórz / Pobierz plik</a>`;
                    } else {
                        div.innerHTML += `<a href="${item.presigned_url}" target="_blank" class="download-link">Download ${item.filename}</a>`;
                    }
                } else {
                    div.innerHTML += `<span>File unavailable / Null URL</span>`;
                }

                mediaList.appendChild(div);
            });
        })
        .catch(console.error);
}

document.getElementById('media-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('media-input');
    if (!fileInput.files.length) return;

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);

    fetchWithAuth('/media/', {
        method: 'POST',
        body: formData // Nie ustawiamy Content-Type, przeglądarka ustawi sama dla FormData na multipart/form-data
    }).then(() => {
        fileInput.value = '';
        loadMedia();
    }).catch(console.error);
});

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag])
    );
}
