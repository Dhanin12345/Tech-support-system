/* ==========================================================================
   SupportPro – Authentication Module (Demo Client-Side Auth)
   Handles Login, Registration, Validation, Password Toggle, Remember Me, Logout
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;

  function setupPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.setAttribute('aria-pressed', String(!showing));
        btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
        const icon = btn.querySelector('i');
        if (icon) icon.className = showing ? 'fa-regular fa-eye' : 'fa-regular fa-eye-slash';
      });
    });
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
  }

  function initLoginPage() {
    const form = document.getElementById('login-form');
    if (!form) return;

    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const rememberBox = document.getElementById('remember-me');
    const errorEl = document.getElementById('login-error');

    // If already logged in, redirect straight to app
    if (SP.getSession()) {
      global.location.href = 'index.html';
      return;
    }

    // Restore remembered email if present
    try {
      const remembered = localStorage.getItem(SP.REMEMBER_KEY);
      if (remembered) {
        emailInput.value = remembered;
        rememberBox.checked = true;
      }
    } catch {}

    // Demo credential buttons
    const DEMO_CREDENTIALS = {
      admin: { email: 'admin@supportpro.io', pass: 'Admin@123' },
      agent: { email: 'agent@supportpro.io', pass: 'Agent@123' },
      customer: { email: 'customer@supportpro.io', pass: 'Customer@123' }
    };

    document.querySelectorAll('[data-demo-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const creds = DEMO_CREDENTIALS[btn.dataset.demoRole];
        if (!creds) return;
        emailInput.value = creds.email;
        passwordInput.value = creds.pass;
        errorEl.textContent = '';
        SP.showToast(`Filled ${btn.dataset.demoRole} demo credentials.`, 'info');
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      errorEl.textContent = '';

      const email = emailInput.value.trim().toLowerCase();
      const password = passwordInput.value;

      if (!isValidEmail(email)) {
        errorEl.textContent = 'Please enter a valid email address.';
        emailInput.setAttribute('aria-invalid', 'true');
        emailInput.focus();
        return;
      }
      emailInput.removeAttribute('aria-invalid');

      if (!password || password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters.';
        passwordInput.setAttribute('aria-invalid', 'true');
        passwordInput.focus();
        return;
      }
      passwordInput.removeAttribute('aria-invalid');

      const data = SP.loadData();
      const user = data.users.find(
        (u) => u.email.toLowerCase() === email && u.password === password
      );

      if (!user) {
        errorEl.textContent = 'Invalid email or password. Try one of the demo accounts below.';
        passwordInput.focus();
        return;
      }

      SP.setSession(user, rememberBox.checked);
      SP.addActivity(`${user.name} (${user.role}) signed in`);
      global.location.href = 'index.html';
    });

    // Forgot Password Demo Modal
    const fpModal = document.getElementById('forgot-password-modal');
    const fpForm = document.getElementById('forgot-password-form');
    const fpStatus = document.getElementById('fp-status');
    document.getElementById('forgot-password-btn')?.addEventListener('click', () => {
      if (fpStatus) fpStatus.textContent = '';
      fpForm?.reset();
      fpModal?.showModal();
    });
    fpForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('fp-email').value.trim().toLowerCase();
      const nextPass = document.getElementById('fp-new-password').value;
      if (!isValidEmail(email) || nextPass.length < 6) {
        fpStatus.textContent = 'Enter a valid email and a new password (min 6 characters).';
        return;
      }
      const data = SP.loadData();
      const user = data.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        fpStatus.textContent = 'No account found with that email in LocalStorage.';
        return;
      }
      user.password = nextPass;
      SP.saveData();
      fpModal?.close();
      SP.showToast('Demo password updated! You can now sign in.', 'success');
    });
  }

  function initRegisterPage() {
    const form = document.getElementById('register-form');
    if (!form) return;

    const nameInput = document.getElementById('reg-name');
    const emailInput = document.getElementById('reg-email');
    const phoneInput = document.getElementById('reg-phone');
    const roleSelect = document.getElementById('reg-role');
    const companyInput = document.getElementById('reg-company');
    const passwordInput = document.getElementById('reg-password');
    const confirmInput = document.getElementById('reg-confirm');
    const errorEl = document.getElementById('register-error');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      errorEl.textContent = '';

      const name = nameInput.value.trim();
      const email = emailInput.value.trim().toLowerCase();
      const phone = phoneInput ? phoneInput.value.trim() : '';
      const role = roleSelect.value;
      const company = companyInput.value.trim() || 'Independent';
      const password = passwordInput.value;
      const confirm = confirmInput.value;

      if (name.length < 2) {
        errorEl.textContent = 'Full name must be at least 2 characters.';
        nameInput.focus();
        return;
      }
      if (!isValidEmail(email)) {
        errorEl.textContent = 'Please enter a valid email address.';
        emailInput.focus();
        return;
      }
      if (phoneInput && phone.length < 5) {
        errorEl.textContent = 'Please enter a valid phone number.';
        phoneInput.focus();
        return;
      }
      if (password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters.';
        passwordInput.focus();
        return;
      }
      if (password !== confirm) {
        errorEl.textContent = 'Passwords do not match.';
        confirmInput.focus();
        return;
      }

      const data = SP.loadData();
      if (data.users.some((u) => u.email.toLowerCase() === email)) {
        errorEl.textContent = 'An account with this email already exists.';
        emailInput.focus();
        return;
      }

      const newUser = {
        id: `USR-${Date.now()}`,
        name,
        email,
        phone: phone || 'Not provided',
        password,
        role,
        company
      };

      if (role === 'customer') {
        const customerId = `CUS-${Date.now()}`;
        newUser.customerId = customerId;
        data.customers.push({
          id: customerId,
          name,
          email,
          phone: phone || 'Not provided',
          company,
          plan: 'Standard'
        });
      } else if (role === 'agent') {
        const agentId = `AGT-${Date.now()}`;
        newUser.agentId = agentId;
        data.agents.push({
          id: agentId,
          name,
          email,
          specialization: 'Software Issue',
          availability: 'Available',
          avgResponseMins: 18
        });
      }

      data.users.push(newUser);
      SP.saveData();
      SP.setSession(newUser, true);
      SP.addActivity(`New ${role} account registered: ${name}`);
      global.location.href = 'index.html';
    });
  }

  function initLogoutButtons() {
    const handleLogout = () => {
      const session = SP.getSession();
      if (session) SP.addActivity(`${session.name} signed out`);
      SP.clearSession();
      global.location.href = 'login.html';
    };

    document.getElementById('logout-btn')?.addEventListener('click', handleLogout);
    document.getElementById('mobile-logout-btn')?.addEventListener('click', handleLogout);
    document.getElementById('popover-logout-btn')?.addEventListener('click', handleLogout);
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupPasswordToggles();
    initLoginPage();
    initRegisterPage();
    initLogoutButtons();
  });
})(window);
