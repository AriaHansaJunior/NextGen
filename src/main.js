import './styles/main.css';

const app = document.querySelector('#app');

if (app) {
  app.innerHTML = `
    <main class="foundation-shell">
      <p class="foundation-eyebrow">SESSION 0 — FOUNDATION</p>
      <h1 class="foundation-title">NextGen</h1>
      <p class="foundation-subtitle">
        Church Multimedia Management Web Application
      </p>
      <p class="foundation-status">
        Local development environment is running with Vite + Vanilla JavaScript.
      </p>
    </main>
  `;
}
