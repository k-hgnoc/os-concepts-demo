const modal = document.getElementById("authModal");
const loginBtn = document.getElementById("loginBtn");
const registerBtn = document.getElementById("registerBtn");
const closeBtn = document.querySelector(".close");
const authForm = document.getElementById("authForm");
const guestView = document.getElementById("guest-view");
const userView = document.getElementById("user-view");
const welcomeText = document.getElementById("welcome-text");
const logoutBtns = document.querySelectorAll(".btn-logout, #logoutBtn");
const passInput = document.getElementById("passwordInput");
const confirmPassInput = document.getElementById("confirmPasswordInput");
const confirmPassWrapper = document.getElementById("confirmPasswordWrapper");
const passRules = document.getElementById("passwordRules");
const ruleLength = document.getElementById("rule-length");
const ruleLower = document.getElementById("rule-lower");
const ruleUpper = document.getElementById("rule-upper");
const ruleNumber = document.getElementById("rule-number");
const mockDB = { "admin": "123A" };
const isSubpage = document.querySelector('.btn-home') !== null;

if (isSubpage && !localStorage.getItem("currentUser")) {
    alert("Please login to view this algorithm!");
    window.location.href = '../index.html';
}

function updateAuthUI() {
    const user = localStorage.getItem("currentUser");
    if (user) {
        if (guestView) guestView.style.display = "none";
        if (userView) {
            userView.style.display = "flex";
            welcomeText.innerText = "Hi, " + user;
        }
        const subpageWelcome = document.getElementById("subpage-welcome");
        if (subpageWelcome) subpageWelcome.innerText = "Hi, " + user;
    } else {
        if (guestView) guestView.style.display = "flex";
        if (userView) userView.style.display = "none";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    updateAuthUI();
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        card.onclick = () => {
            if (!localStorage.getItem("currentUser")) {
                alert("Please login to view this algorithm!");
                switchMode("LOGIN");
                return;
            }
            window.location.href = card.dataset.href;
        };
    });

    const searchInput = document.querySelector('.search-container input');
    const btnSearch = document.querySelector('.btn-search');
    if (searchInput) {
        searchInput.addEventListener('focus', function() {
            if (!localStorage.getItem("currentUser")) {
                this.blur();
                alert("Please login to search!");
                switchMode("LOGIN");
            }
        });
        const performSearch = () => {
            const query = searchInput.value.toLowerCase().trim();
            cards.forEach(card => {
                const title = card.querySelector('h3').innerText.toLowerCase();
                card.style.display = title.includes(query) ? 'flex' : 'none';
            });
        };
        searchInput.addEventListener('input', performSearch);
        if (btnSearch) btnSearch.onclick = performSearch;
    }
});

function switchMode(mode) {
    if (!modal) return;
    modal.style.display = "block";
    const modalContent = document.querySelector(".modal-content");
    const btnSubmit = document.querySelector(".btn-submit");
    const modalTitle = document.getElementById("modalTitle");
    
    if (mode === "LOGIN") {
        modalTitle.innerText = "LOGIN";
        modalTitle.style.color = "#ff4d4d";
        if (modalContent) modalContent.style.borderColor = "#ff4d4d";
        if (btnSubmit) {
            btnSubmit.style.background = "#ff4d4d";
            btnSubmit.style.color = "#ffffff";
            btnSubmit.innerText = "LOGIN";
        }
        if (confirmPassWrapper) confirmPassWrapper.style.display = "none";
        if (passRules) passRules.style.display = "none";
        if (confirmPassInput) confirmPassInput.required = false;
    } else {
        modalTitle.innerText = "REGISTER";
        modalTitle.style.color = "#007bff";
        if (modalContent) modalContent.style.borderColor = "#007bff";
        if (btnSubmit) {
            btnSubmit.style.background = "#007bff";
            btnSubmit.style.color = "#ffffff";
            btnSubmit.innerText = "REGISTER";
        }
        if (confirmPassWrapper) confirmPassWrapper.style.display = "flex";
        if (passRules) passRules.style.display = "block";
        if (confirmPassInput) confirmPassInput.required = true;
    }
}

if (loginBtn) loginBtn.onclick = () => switchMode("LOGIN");
if (registerBtn) registerBtn.onclick = () => switchMode("REGISTER");
if (closeBtn) closeBtn.onclick = () => modal.style.display = "none";

document.querySelectorAll('.toggle-password').forEach(icon => {
    icon.onclick = function() {
        const targetInput = document.getElementById(this.getAttribute('data-target'));
        if (targetInput.type === "password") {
            targetInput.type = "text";
            this.innerText = "🙈";
        } else {
            targetInput.type = "password";
            this.innerText = "👁️";
        }
    };
});

if (passInput) {
    passInput.addEventListener("input", function() {
        if (document.getElementById("modalTitle").innerText === "REGISTER") {
            const val = this.value;
            const hasLen = val.length >= 5;
            const hasLow = /[a-z]/.test(val);
            const hasUp = /[A-Z]/.test(val);
            const hasNum = /[0-9]/.test(val);
            ruleLength.className = hasLen ? "valid" : "invalid";
            ruleLength.innerText = hasLen ? "✔️ At least 5 characters" : "❌ At least 5 characters";
            ruleLower.className = hasLow ? "valid" : "invalid";
            ruleLower.innerText = hasLow ? "✔️ Lowercase letter" : "❌ Lowercase letter";
            ruleUpper.className = hasUp ? "valid" : "invalid";
            ruleUpper.innerText = hasUp ? "✔️ Uppercase letter" : "❌ Uppercase letter";
            ruleNumber.className = hasNum ? "valid" : "invalid";
            ruleNumber.innerText = hasNum ? "✔️ Number" : "❌ Number";
        }
    });
}

if (authForm) {
    authForm.onsubmit = (e) => {
        e.preventDefault();
        const user = document.getElementById("usernameInput").value.trim();
        const mode = document.getElementById("modalTitle").innerText;
        
        if (mode === "REGISTER") {
            const val = passInput.value;
            if (val.length < 5 || !/[a-z]/.test(val) || !/[A-Z]/.test(val) || !/[0-9]/.test(val)) {
                alert("Password requirements not met!");
                return;
            }
            if (val !== confirmPassInput.value) {
                alert("Passwords do not match!");
                return;
            }
            if (mockDB.hasOwnProperty(user)) {
                alert("Account exists! Switching to login.");
                switchMode("LOGIN");
                return;
            }
            mockDB[user] = val;
            alert("Registered successfully!");
            localStorage.setItem("currentUser", user);
            location.reload();
        } else {
            if (user === "admin" || (mockDB.hasOwnProperty(user) && mockDB[user] === passInput.value)) {
                localStorage.setItem("currentUser", user);
                location.reload();
            } else {
                alert("Invalid username or password!");
            }
        }
    };
}

logoutBtns.forEach(btn => {
    btn.onclick = () => {
        localStorage.removeItem("currentUser");
        window.location.href = isSubpage ? '../index.html' : 'index.html';
    };
});