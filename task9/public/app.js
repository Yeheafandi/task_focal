const state = {
  user: null,
  cars: [],
  adminCars: [],
  page: 1,
  pages: 1,
  filters: {},
  pendingCarId: null
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const authDialog = $("#auth-dialog");
const detailDialog = $("#car-detail-dialog");
const editorDialog = $("#car-editor-dialog");
const statuses = ["Pending", "Approved", "Completed", "Cancelled"];

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not available";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function imageUrl(car) {
  const candidate = Array.isArray(car.images) ? car.images[0] : "";
  if (!candidate) return "";
  try {
    const url = new URL(candidate, window.location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function imageMarkup(car, className = "") {
  const src = imageUrl(car);
  const label = `${car.brand || ""} ${car.model || ""}`.trim();
  return src
    ? `<div class="${className}"><img data-fallback src="${escapeHtml(src)}" alt="${escapeHtml(label)}"></div>`
    : `<div class="${className}"><span class="car-photo-placeholder">${escapeHtml(car.brand || "AV")}</span></div>`;
}

function bindBrokenImages(root = document) {
  $$("img[data-fallback]", root).forEach((image) => {
    image.addEventListener("error", () => {
      const placeholder = document.createElement("span");
      placeholder.className = "car-photo-placeholder";
      placeholder.textContent = image.alt.split(" ")[0] || "AV";
      image.replaceWith(placeholder);
    }, { once: true });
  });
}

function toast(message, isError = false) {
  const region = $("#toast-region");
  const item = document.createElement("div");
  item.className = `toast${isError ? " error" : ""}`;
  item.textContent = message;
  region.append(item);
  window.setTimeout(() => item.remove(), 4800);
}

async function api(path, options = {}) {
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  const request = {
    ...options,
    headers,
    credentials: "same-origin"
  };

  if (options.body && typeof options.body !== "string") {
    headers["Content-Type"] = "application/json";
    request.body = JSON.stringify(options.body);
  }

  const response = await fetch(path, request);
  const text = await response.text();
  let payload = {};
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text };
    }
  }

  if (!response.ok) {
    const detail = Array.isArray(payload.data)
      ? payload.data.map((item) => item.message).filter(Boolean).join(", ")
      : typeof payload.data === "string" ? payload.data : "";
    throw new Error([payload.message || `Request failed (${response.status})`, detail].filter(Boolean).join(": "));
  }
  return payload;
}

function openDialog(dialog) {
  if (!dialog.open) dialog.showModal();
}

function closeDialog(dialog) {
  if (dialog.open) dialog.close();
}

function setAuthMode(mode) {
  const signup = mode === "signup";
  $("#auth-form").dataset.mode = mode;
  $("#auth-title").textContent = signup ? "Make yourself at home." : "Good to see you.";
  $("#auth-eyebrow").textContent = signup ? "JOIN AUTOVAULT" : "WELCOME BACK";
  $("#auth-copy").textContent = signup
    ? "Create an account to book a drive and keep track of your requests."
    : "Sign in to manage your AutoVault experience.";
  $("#auth-submit").innerHTML = `${signup ? "Create account" : "Sign in"} <span>↗</span>`;
  $("#auth-switch-copy").textContent = signup ? "Already have an account?" : "New to AutoVault?";
  $("#auth-switch").textContent = signup ? "Sign in" : "Create an account";
  $$(".signup-only").forEach((field) => {
    field.hidden = !signup;
    const input = $("input", field);
    input.required = signup && input.name === "name";
  });
  const password = $('#auth-form input[name="password"]');
  password.autocomplete = signup ? "new-password" : "current-password";
  $("#auth-error").textContent = "";
}

function showAuth(mode = "login") {
  setAuthMode(mode);
  openDialog(authDialog);
}

function renderAuth() {
  const signedIn = Boolean(state.user);
  $("#auth-open").hidden = signedIn;
  $("#logout-button").hidden = !signedIn;
  $("#user-label").hidden = !signedIn;
  $("#user-label").textContent = signedIn
    ? `${state.user.name} · ${state.user.role}`
    : "";
  $("#customer-nav").hidden = !signedIn || state.user.role !== "user";
  $("#admin-nav").hidden = !signedIn || state.user.role !== "admin";
  $("#customer-area").hidden = !signedIn || state.user.role !== "user";
  $("#admin-area").hidden = !signedIn || state.user.role !== "admin";

  if (!signedIn) {
    $("#my-drives").innerHTML = '<p class="empty-state">Sign in to see your test drive requests.</p>';
    $("#admin-car-list").innerHTML = "";
    $("#admin-drive-list").innerHTML = "";
    $("#user-list").innerHTML = "";
    return;
  }

  if (state.user.role === "user") {
    $("#customer-role").textContent = "CUSTOMER ACCOUNT";
    fillProfile();
    loadMyDrives();
  } else if (state.user.role === "admin") {
    loadAdminDashboard();
  }
}

function fillProfile() {
  const form = $("#profile-form");
  form.elements.name.value = state.user.name || "";
  form.elements.email.value = state.user.email || "";
  form.elements.phone.value = state.user.phone || "";
  form.elements.avatar.value = state.user.avatar || "";
}

function makeCarCard(car) {
  const available = car.isAvailable !== false;
  const availability = available ? "Available" : "Sold";
  const details = [
    car.year,
    car.transmission,
    car.fuelType,
    `${Number(car.mileage || 0).toLocaleString("en-US")} km`
  ].filter(Boolean);

  return `
    <article class="car-card">
      <div class="car-photo">
        ${imageUrl(car)
          ? `<img data-fallback src="${escapeHtml(imageUrl(car))}" alt="${escapeHtml(`${car.brand} ${car.model}`)}">`
          : `<span class="car-photo-placeholder">${escapeHtml(car.brand || "AV")}</span>`}
        <span class="car-badge${available ? "" : " sold"}">${escapeHtml(availability)}</span>
      </div>
      <div class="car-card-content">
        <div class="car-card-topline"><span>${escapeHtml(car.brand || "")}</span><span>${car.isFeatured ? "✳ Featured" : ""}</span></div>
        <h3>${escapeHtml(car.model || "Vehicle")}</h3>
        <div class="car-specs">${details.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
        <div class="car-card-bottom">
          <strong class="car-price">${formatPrice(car.price)}</strong>
          <button class="button button-outline card-action" type="button" data-view-car="${escapeHtml(car._id)}">View details <span>↗</span></button>
        </div>
      </div>
    </article>`;
}

function renderFeatured(cars) {
  const container = $("#featured-cars");
  container.innerHTML = cars.length
    ? cars.slice(0, 3).map(makeCarCard).join("")
    : '<p class="empty-state">No featured vehicles right now. Explore the full collection below.</p>';
  bindBrokenImages(container);
}

function renderCars(cars) {
  const container = $("#car-list");
  container.innerHTML = cars.length
    ? cars.map(makeCarCard).join("")
    : '<p class="empty-state">No cars match those filters. Try changing your search.</p>';
  bindBrokenImages(container);
}

function renderPagination() {
  const container = $("#pagination");
  if (state.pages <= 1) {
    container.innerHTML = "";
    return;
  }
  const start = Math.max(1, state.page - 2);
  const end = Math.min(state.pages, start + 4);
  const pages = [];
  pages.push(`<button class="page-button" type="button" data-page="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""} aria-label="Previous page">‹</button>`);
  for (let page = start; page <= end; page += 1) {
    pages.push(`<button class="page-button${page === state.page ? " active" : ""}" type="button" data-page="${page}" aria-label="Page ${page}" ${page === state.page ? 'aria-current="page"' : ""}>${page}</button>`);
  }
  pages.push(`<button class="page-button" type="button" data-page="${state.page + 1}" ${state.page >= state.pages ? "disabled" : ""} aria-label="Next page">›</button>`);
  container.innerHTML = pages.join("");
}

async function loadCars(page = 1) {
  state.page = page;
  const params = new URLSearchParams({ page: String(page), limit: "9" });
  Object.entries(state.filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  $("#results-count").textContent = "Loading inventory…";
  try {
    const result = await api(`/api/cars?${params}`);
    state.cars = result.data || [];
    state.pages = result.pagination?.pages || 1;
    state.page = result.pagination?.page || page;
    $("#results-count").textContent = `${result.pagination?.total ?? state.cars.length} vehicles to explore`;
    renderCars(state.cars);
    renderPagination();
  } catch (error) {
    $("#results-count").textContent = "Inventory could not be loaded.";
    $("#car-list").innerHTML = '<p class="empty-state">Could not load vehicles. Check that the backend and database are running, then try again.</p>';
    $("#pagination").innerHTML = "";
    toast(error.message, true);
  }
}

async function loadFeatured() {
  try {
    const result = await api("/api/cars/featured");
    renderFeatured(result.data || []);
  } catch (error) {
    $("#featured-cars").innerHTML = '<p class="empty-state">Featured vehicles are unavailable right now.</p>';
    toast(error.message, true);
  }
}

function specsMarkup(car) {
  const specs = car.specifications || {};
  const items = [
    ["Engine", specs.engine || "—"],
    ["Horsepower", specs.horsepower ? `${specs.horsepower} hp` : "—"],
    ["Seats", specs.seats || "—"]
  ];
  return items.map(([label, value]) => `
    <div class="detail-spec"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>
  `).join("");
}

async function openCarDetails(id) {
  $("#car-detail-content").innerHTML = '<p class="empty-state">Loading vehicle details…</p>';
  openDialog(detailDialog);
  try {
    const result = await api(`/api/cars/${encodeURIComponent(id)}`);
    const car = result.data;
    const image = imageUrl(car);
    const creator = car.createdBy?.name ? `Added by ${escapeHtml(car.createdBy.name)}` : "";
    const canBook = state.user?.role === "user" && car.isAvailable;
    const bookingContent = canBook
      ? `<form class="detail-book-form" id="detail-book-form" data-car-id="${escapeHtml(car._id)}">
           <label>Choose a time<input name="requestedDate" type="datetime-local" required min="${getLocalDateTime()}"></label>
           <button class="button button-accent" type="submit">Book a test drive <span>↗</span></button>
         </form>`
      : !state.user
        ? `<div class="detail-book-form"><p class="detail-creator">Sign in as a customer to book a test drive.</p><button class="button button-accent" type="button" data-signin-book="${escapeHtml(car._id)}">Sign in to book <span>↗</span></button></div>`
        : state.user.role === "admin"
          ? '<p class="detail-creator">Admin accounts cannot book customer test drives.</p>'
          : '<p class="detail-creator">This vehicle is currently unavailable for test drives.</p>';

    $("#car-detail-content").innerHTML = `
      ${image
        ? `<div class="detail-photo"><img data-fallback src="${escapeHtml(image)}" alt="${escapeHtml(`${car.brand} ${car.model}`)}"></div>`
        : `<div class="detail-photo"><span class="car-photo-placeholder">${escapeHtml(car.brand || "AV")}</span></div>`}
      <div class="detail-body">
        <p class="eyebrow">${escapeHtml(car.condition || "VEHICLE")} · ${escapeHtml(car.year)}</p>
        <h2>${escapeHtml(car.brand)} ${escapeHtml(car.model)}</h2>
        <p class="detail-subtitle">${escapeHtml([car.transmission, car.fuelType, `${Number(car.mileage || 0).toLocaleString("en-US")} km`, car.color].filter(Boolean).join(" · "))}</p>
        <p class="detail-price">${formatPrice(car.price)}</p>
        <p class="detail-description">${escapeHtml(car.description || "A standout addition to the AutoVault collection.")}</p>
        <div class="detail-spec-grid">${specsMarkup(car)}</div>
        ${bookingContent}
        ${creator ? `<p class="detail-creator">${creator}</p>` : ""}
      </div>`;
    bindBrokenImages($("#car-detail-content"));
  } catch (error) {
    $("#car-detail-content").innerHTML = `<p class="empty-state">${escapeHtml(error.message)}</p>`;
  }
}

function getLocalDateTime() {
  const date = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16);
}

function statusClass(status) {
  return String(status || "").toLowerCase();
}

function renderMyDrives(drives) {
  const container = $("#my-drives");
  if (!drives.length) {
    container.innerHTML = '<p class="empty-state">No test drives yet. Find a car you love and book a time.</p>';
    return;
  }
  container.innerHTML = drives.map((drive) => {
    const car = drive.carId || {};
    return `
      <article class="drive-item">
        <div class="drive-info">
          <strong>${escapeHtml(`${car.brand || "Vehicle"} ${car.model || ""}`)}</strong>
          <span>${escapeHtml(formatDate(drive.requestedDate))}</span>
        </div>
        <span class="status-pill status-${escapeHtml(statusClass(drive.status))}">${escapeHtml(drive.status)}</span>
      </article>`;
  }).join("");
}

async function loadMyDrives() {
  try {
    const result = await api("/api/test-drives/my");
    renderMyDrives(result.data || []);
  } catch (error) {
    $("#my-drives").innerHTML = `<p class="empty-state">${escapeHtml(error.message)}</p>`;
  }
}

async function loadCurrentUser() {
  try {
    const result = await api("/api/auth/profile");
    state.user = result.data;
    renderAuth();
  } catch (error) {
    if (!/401|unauthorized/i.test(error.message)) toast(error.message, true);
    state.user = null;
    renderAuth();
  }
}

function renderStats(stats) {
  const items = [
    ["Cars in stock", stats.totalCars],
    ["Registered customers", stats.totalUsers],
    ["Pending test drives", stats.pendingTestDrives]
  ];
  $("#admin-stats").innerHTML = items.map(([label, value]) => `
    <div class="stat-card"><span>${escapeHtml(label)}</span><strong>${Number(value) || 0}</strong></div>
  `).join("");
}

async function loadAdminStats() {
  try {
    const result = await api("/api/admin/stats");
    renderStats(result.data || {});
  } catch (error) {
    toast(error.message, true);
  }
}

async function loadAllCars() {
  const first = await api("/api/cars?page=1&limit=100");
  const cars = first.data || [];
  const pages = first.pagination?.pages || 1;
  for (let page = 2; page <= pages; page += 1) {
    const result = await api(`/api/cars?page=${page}&limit=100`);
    cars.push(...(result.data || []));
  }
  state.adminCars = cars;
  renderAdminCars();
}

function renderAdminCars() {
  const container = $("#admin-car-list");
  if (!state.adminCars.length) {
    container.innerHTML = '<p class="empty-state">Your inventory is empty. Add your first vehicle.</p>';
    return;
  }
  container.innerHTML = state.adminCars.map((car) => `
    <article class="admin-car-item">
      <div class="admin-car-summary">
        <strong>${escapeHtml(`${car.brand} ${car.model}`)}</strong>
        <span>${escapeHtml(car.year)} · ${formatPrice(car.price)} · ${car.isAvailable ? "Available" : "Sold"}</span>
      </div>
      <div class="admin-car-actions">
        <button class="icon-button" type="button" data-edit-car="${escapeHtml(car._id)}">Edit</button>
        <button class="icon-button" type="button" data-toggle-car="${escapeHtml(car._id)}">${car.isAvailable ? "Mark sold" : "Mark available"}</button>
        <button class="icon-button danger" type="button" data-delete-car="${escapeHtml(car._id)}">Delete</button>
      </div>
    </article>
  `).join("");
}

async function loadAdminDrives() {
  try {
    const result = await api("/api/test-drives");
    renderAdminDrives(result.data || []);
  } catch (error) {
    $("#admin-drive-list").innerHTML = `<p class="empty-state">${escapeHtml(error.message)}</p>`;
  }
}

function renderAdminDrives(drives) {
  const container = $("#admin-drive-list");
  if (!drives.length) {
    container.innerHTML = '<p class="empty-state">There are no test drive requests yet.</p>';
    return;
  }
  container.innerHTML = drives.map((drive) => {
    const car = drive.carId || {};
    const user = drive.userId || {};
    return `
      <article class="admin-drive-item">
        <div class="drive-info"><strong>${escapeHtml(`${car.brand || "Vehicle"} ${car.model || ""}`)}</strong><span>${escapeHtml(formatDate(drive.requestedDate))}</span></div>
        <div class="drive-info"><strong>${escapeHtml(user.name || "Customer")}</strong><span>${escapeHtml(user.email || "")}</span></div>
        <select aria-label="Booking status" data-status-select="${escapeHtml(drive._id)}">
          ${statuses.map((status) => `<option ${status === drive.status ? "selected" : ""}>${status}</option>`).join("")}
        </select>
        <button class="button button-outline button-small" type="button" data-save-status="${escapeHtml(drive._id)}">Update</button>
      </article>`;
  }).join("");
}

async function loadAdminUsers() {
  try {
    const result = await api("/api/admin/users");
    const users = result.data || [];
    $("#user-list").innerHTML = users.length
      ? users.map((user) => `
          <tr>
            <td>${escapeHtml(user.name)}</td>
            <td>${escapeHtml(user.email)}</td>
            <td>${escapeHtml(user.phone || "—")}</td>
            <td>${escapeHtml(new Date(user.createdAt).toLocaleDateString("en-US"))}</td>
          </tr>`).join("")
      : '<tr><td colspan="4" class="empty-state">No customers registered yet.</td></tr>';
  } catch (error) {
    $("#user-list").innerHTML = `<tr><td colspan="4" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
  }
}

async function loadAdminDashboard() {
  await Promise.allSettled([loadAdminStats(), loadAllCars(), loadAdminDrives(), loadAdminUsers()]);
}

function openCarEditor(car = null) {
  const form = $("#car-editor-form");
  form.reset();
  form.elements.id.value = car?._id || "";
  form.elements.brand.value = car?.brand || "";
  form.elements.model.value = car?.model || "";
  form.elements.year.value = car?.year || new Date().getFullYear();
  form.elements.price.value = car?.price ?? "";
  form.elements.mileage.value = car?.mileage ?? 0;
  form.elements.fuelType.value = car?.fuelType || "Petrol";
  form.elements.transmission.value = car?.transmission || "Automatic";
  form.elements.condition.value = car?.condition || "New";
  form.elements.color.value = car?.color || "";
  form.elements.engine.value = car?.specifications?.engine || "";
  form.elements.horsepower.value = car?.specifications?.horsepower ?? "";
  form.elements.seats.value = car?.specifications?.seats ?? "";
  form.elements.images.value = (car?.images || []).join(", ");
  form.elements.description.value = car?.description || "";
  form.elements.isAvailable.checked = car?.isAvailable ?? true;
  form.elements.isFeatured.checked = car?.isFeatured ?? false;
  $("#car-editor-title").textContent = car ? "Edit vehicle" : "Add a vehicle";
  $("#car-editor-error").textContent = "";
  openDialog(editorDialog);
}

function carPayload(form) {
  const value = (name) => form.elements[name].value.trim();
  const specifications = {};
  if (value("engine")) specifications.engine = value("engine");
  if (value("horsepower")) specifications.horsepower = Number(value("horsepower"));
  if (value("seats")) specifications.seats = Number(value("seats"));

  return {
    brand: value("brand"),
    model: value("model"),
    year: Number(value("year")),
    price: Number(value("price")),
    mileage: Number(value("mileage")),
    fuelType: value("fuelType"),
    transmission: value("transmission"),
    condition: value("condition"),
    color: value("color"),
    isAvailable: form.elements.isAvailable.checked,
    isFeatured: form.elements.isFeatured.checked,
    images: value("images").split(",").map((image) => image.trim()).filter(Boolean),
    description: value("description"),
    specifications
  };
}

function setAdminTab(tab) {
  $$(".admin-tab").forEach((button) => {
    const active = button.dataset.adminTab === tab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  $$("[data-admin-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.adminPanel !== tab;
  });
}

$("#current-year").textContent = new Date().getFullYear();

$("#auth-open").addEventListener("click", () => showAuth("login"));
$("#auth-switch").addEventListener("click", () => {
  setAuthMode($("#auth-form").dataset.mode === "login" ? "signup" : "login");
});

$$("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => closeDialog(button.closest("dialog")));
});

[authDialog, detailDialog, editorDialog].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });
});

$("#auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const mode = form.dataset.mode;
  const body = {
    email: form.elements.email.value.trim(),
    password: form.elements.password.value
  };
  if (mode === "signup") {
    body.name = form.elements.name.value.trim();
    body.phone = form.elements.phone.value.trim();
  }
  const submit = $("#auth-submit");
  submit.disabled = true;
  $("#auth-error").textContent = "";
  try {
    if (mode === "signup") {
      await api("/api/auth/signup", { method: "POST", body });
      form.reset();
      form.elements.email.value = body.email;
      setAuthMode("login");
      toast("Account created. Sign in to continue.");
    } else {
      await api("/api/auth/login", { method: "POST", body });
      form.reset();
      closeDialog(authDialog);
      await loadCurrentUser();
      toast(`Welcome to AutoVault, ${state.user?.name || "you're signed in"}.`);
      if (state.pendingCarId && state.user?.role === "user") {
        const carId = state.pendingCarId;
        state.pendingCarId = null;
        await openCarDetails(carId);
      }
    }
  } catch (error) {
    $("#auth-error").textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

$("#logout-button").addEventListener("click", async () => {
  try {
    await api("/api/auth/logout", { method: "POST" });
    state.user = null;
    renderAuth();
    toast("You have signed out.");
  } catch (error) {
    toast(error.message, true);
  }
});

$("#filter-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  state.filters = Object.fromEntries([...formData.entries()].map(([key, value]) => [key, String(value).trim()]));
  loadCars(1);
});

$("#filter-reset").addEventListener("click", () => {
  $("#filter-form").reset();
  state.filters = {};
  loadCars(1);
});

$("#pagination").addEventListener("click", (event) => {
  const button = event.target.closest("[data-page]");
  if (!button || button.disabled) return;
  loadCars(Number(button.dataset.page));
  $("#inventory").scrollIntoView({ behavior: "smooth" });
});

document.addEventListener("click", async (event) => {
  const signInToBook = event.target.closest("[data-signin-book]");
  if (signInToBook) {
    state.pendingCarId = signInToBook.dataset.signinBook;
    closeDialog(detailDialog);
    showAuth("login");
    return;
  }

  const viewButton = event.target.closest("[data-view-car]");
  if (viewButton) {
    await openCarDetails(viewButton.dataset.viewCar);
    return;
  }

  const editButton = event.target.closest("[data-edit-car]");
  if (editButton) {
    const car = state.adminCars.find((item) => item._id === editButton.dataset.editCar);
    if (car) openCarEditor(car);
    return;
  }

  const toggleButton = event.target.closest("[data-toggle-car]");
  if (toggleButton) {
    toggleButton.disabled = true;
    try {
      await api(`/api/cars/${encodeURIComponent(toggleButton.dataset.toggleCar)}/availability`, { method: "PATCH" });
      await Promise.all([loadAllCars(), loadCars(state.page), loadFeatured(), loadAdminStats()]);
      toast("Vehicle availability updated.");
    } catch (error) {
      toast(error.message, true);
      toggleButton.disabled = false;
    }
    return;
  }

  const deleteButton = event.target.closest("[data-delete-car]");
  if (deleteButton) {
    const car = state.adminCars.find((item) => item._id === deleteButton.dataset.deleteCar);
    const name = car ? `${car.brand} ${car.model}` : "this vehicle";
    if (!window.confirm(`Delete ${name}? Related test drive requests will also be removed.`)) return;
    deleteButton.disabled = true;
    try {
      await api(`/api/cars/${encodeURIComponent(deleteButton.dataset.deleteCar)}`, { method: "DELETE" });
      await Promise.all([loadAllCars(), loadCars(state.page), loadFeatured(), loadAdminStats(), loadAdminDrives()]);
      toast("Vehicle removed from inventory.");
    } catch (error) {
      toast(error.message, true);
      deleteButton.disabled = false;
    }
    return;
  }

  const saveStatus = event.target.closest("[data-save-status]");
  if (saveStatus) {
    const id = saveStatus.dataset.saveStatus;
    const select = $(`[data-status-select="${CSS.escape(id)}"]`);
    saveStatus.disabled = true;
    try {
      await api(`/api/test-drives/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: { status: select.value }
      });
      await Promise.all([loadAdminDrives(), loadAdminStats()]);
      toast("Test drive status updated.");
    } catch (error) {
      toast(error.message, true);
      saveStatus.disabled = false;
    }
  }
});

$("#car-detail-content").addEventListener("submit", async (event) => {
  if (event.target.id !== "detail-book-form") return;
  event.preventDefault();
  if (!state.user) {
    state.pendingCarId = event.target.dataset.carId;
    closeDialog(detailDialog);
    showAuth("login");
    return;
  }
  const requestedDate = new Date(event.target.elements.requestedDate.value);
  if (Number.isNaN(requestedDate.getTime()) || requestedDate <= new Date()) {
    toast("Choose a future date and time.", true);
    return;
  }
  const submit = $("button[type='submit']", event.target);
  submit.disabled = true;
  try {
    await api("/api/test-drives", {
      method: "POST",
      body: {
        carId: event.target.dataset.carId,
        requestedDate: requestedDate.toISOString()
      }
    });
    closeDialog(detailDialog);
    await loadMyDrives();
    toast("Your test drive request has been sent.");
    $("#customer-area").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    toast(error.message, true);
    submit.disabled = false;
  }
});

$("#profile-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = $("button[type='submit']", form);
  submit.disabled = true;
  try {
    const result = await api("/api/auth/profile", {
      method: "PUT",
      body: {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        avatar: form.elements.avatar.value.trim()
      }
    });
    state.user = result.data;
    renderAuth();
    toast("Profile saved.");
  } catch (error) {
    toast(error.message, true);
  } finally {
    submit.disabled = false;
  }
});

$("#refresh-drives").addEventListener("click", loadMyDrives);
$("#refresh-admin-drives").addEventListener("click", loadAdminDrives);
$("#refresh-users").addEventListener("click", loadAdminUsers);
$("#add-car-button").addEventListener("click", () => openCarEditor());
$$(".admin-tab").forEach((button) => {
  button.addEventListener("click", () => setAdminTab(button.dataset.adminTab));
});

$("#car-editor-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const id = form.elements.id.value;
  const submit = $("button[type='submit']", form);
  submit.disabled = true;
  $("#car-editor-error").textContent = "";
  try {
    await api(id ? `/api/cars/${encodeURIComponent(id)}` : "/api/cars", {
      method: id ? "PUT" : "POST",
      body: carPayload(form)
    });
    closeDialog(editorDialog);
    await Promise.all([loadAllCars(), loadCars(state.page), loadFeatured(), loadAdminStats()]);
    toast(id ? "Vehicle details updated." : "Vehicle added to inventory.");
  } catch (error) {
    $("#car-editor-error").textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

$("#menu-toggle").addEventListener("click", () => {
  const nav = $(".main-nav");
  const isOpen = nav.classList.toggle("open");
  $("#menu-toggle").setAttribute("aria-expanded", String(isOpen));
});
$$(".main-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    $(".main-nav").classList.remove("open");
    $("#menu-toggle").setAttribute("aria-expanded", "false");
  });
});

async function initialize() {
  await Promise.allSettled([loadFeatured(), loadCars(), loadCurrentUser()]);
}

initialize();
