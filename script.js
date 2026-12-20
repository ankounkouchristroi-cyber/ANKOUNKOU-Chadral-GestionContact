'use strict';

const STORAGE_KEY = 'contacts_v1';

let contacts = [];
let currentSearch = '';
let currentSort = 'lastName';
let editingId = null;

const $ = (id) => document.getElementById(id);

const form = $('contactForm');
const contactIdInput = $('contactId');
const firstNameInput = $('firstName');
const lastNameInput = $('lastName');
const emailInput = $('email');
const phoneInput = $('phone');
const companyInput = $('company');
const notesInput = $('notes');
const submitBtn = $('submitBtn');
const cancelBtn = $('cancelBtn');
const contactList = $('contactList');
const emptyState = $('emptyState');
const counter = $('counter');
const shownCount = $('shownCount');
const searchInput = $('searchInput');
const sortSelect = $('sortSelect');
const exportBtn = $('exportBtn');
const importInput = $('importInput');

const errors = {
  firstName: $('firstNameError'),
  lastName: $('lastNameError'),
  email: $('emailError'),
  phone: $('phoneError'),
  company: $('companyError'),
};

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function debounce(fn, delay = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function loadContacts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(c =>
      c && typeof c.id === 'string' &&
      typeof c.firstName === 'string' &&
      typeof c.lastName === 'string'
    );
  } catch (e) {
    console.warn('Erreur lecture localStorage :', e);
    return [];
  }
}

function saveContacts() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
  } catch (e) {
    console.warn('Erreur écriture localStorage :', e);
  }
}

function setError(field, message) {
  const el = errors[field];
  const input = $(field);
  if (!el || !input) return;
  el.textContent = message || '';
  input.classList.toggle('invalid', Boolean(message));
}

function clearErrors() {
  Object.keys(errors).forEach(field => setError(field, ''));
}

function validateFirstName(silent = false) {
  const value = firstNameInput.value.trim();
  const regex = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s'-]{1,39}$/;

  if (value.length === 0) {
    if (!silent) setError('firstName', 'Le prénom est obligatoire.');
    return false;
  }
  if (!regex.test(value)) {
    if (!silent) setError('firstName', 'Prénom invalide (lettres, espaces, apostrophes, tirets).');
    return false;
  }
  setError('firstName', '');
  return true;
}

function validateLastName(silent = false) {
  const value = lastNameInput.value.trim();
  const regex = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s'-]{1,39}$/;

  if (value.length === 0) {
    if (!silent) setError('lastName', 'Le nom est obligatoire.');
    return false;
  }
  if (!regex.test(value)) {
    if (!silent) setError('lastName', 'Nom invalide (lettres, espaces, apostrophes, tirets).');
    return false;
  }
  setError('lastName', '');
  return true;
}

function validateEmail(silent = false) {
  const value = emailInput.value.trim().toLowerCase();
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  if (value.length === 0) {
    if (!silent) setError('email', "L'email est obligatoire.");
    return false;
  }
  if (!regex.test(value)) {
    if (!silent) setError('email', 'Email invalide (ex : nom@domaine.com).');
    return false;
  }

  const duplicate = contacts.some(c =>
    c.id !== editingId && c.email && c.email.toLowerCase() === value
  );
  if (duplicate) {
    if (!silent) setError('email', 'Cet email est déjà utilisé.');
    return false;
  }

  setError('email', '');
  return true;
}

function validatePhone(silent = false) {
  const value = phoneInput.value.trim();
  const regex = /^\+?[\d\s().-]{7,20}$/;

  if (value.length === 0) {
    if (!silent) setError('phone', 'Le téléphone est obligatoire.');
    return false;
  }
  if (!regex.test(value)) {
    if (!silent) setError('phone', 'Téléphone invalide (chiffres, +, espaces, tirets, parenthèses).');
    return false;
  }
  setError('phone', '');
  return true;
}

function validateCompany(silent = false) {
  const value = companyInput.value.trim();

  if (value.length === 0) {
    setError('company', '');
    return true;
  }

  const regex = /^[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9\s'&.,-]{0,59}$/;
  if (!regex.test(value)) {
    if (!silent) setError('company', "Entreprise invalide (lettres, chiffres, espaces, ' & . , -).");
    return false;
  }
  setError('company', '');
  return true;
}

function validateAll() {
  const results = [
    validateFirstName(),
    validateLastName(),
    validateEmail(),
    validatePhone(),
    validateCompany(),
  ];
  return results.every(Boolean);
}

function resetForm() {
  form.reset();
  contactIdInput.value = '';
  editingId = null;
  submitBtn.textContent = 'Ajouter';
  cancelBtn.hidden = true;
  clearErrors();
}

function enterEditMode(contact) {
  editingId = contact.id;
  contactIdInput.value = contact.id;
  firstNameInput.value = contact.firstName;
  lastNameInput.value = contact.lastName;
  emailInput.value = contact.email || '';
  phoneInput.value = contact.phone || '';
  companyInput.value = contact.company || '';
  notesInput.value = contact.notes || '';
  submitBtn.textContent = 'Enregistrer';
  cancelBtn.hidden = false;
  firstNameInput.focus();
}

function exitEditMode() {
  resetForm();
}

function addContact() {
  if (!validateAll()) {
    const firstInvalid = form.querySelector('.invalid');
    if (firstInvalid) firstInvalid.focus();
    return;
  }

  const newContact = {
    id: generateId(),
    firstName: firstNameInput.value.trim(),
    lastName: lastNameInput.value.trim(),
    email: emailInput.value.trim().toLowerCase(),
    phone: phoneInput.value.trim(),
    company: companyInput.value.trim(),
    notes: notesInput.value.trim(),
    createdAt: Date.now(),
  };

  contacts.push(newContact);
  saveContacts();
  renderContacts();
  resetForm();
  firstNameInput.focus();
}

function updateContact(id) {
  if (!validateAll()) {
    const firstInvalid = form.querySelector('.invalid');
    if (firstInvalid) firstInvalid.focus();
    return;
  }

  const contact = contacts.find(c => c.id === id);
  if (!contact) return;

  contact.firstName = firstNameInput.value.trim();
  contact.lastName = lastNameInput.value.trim();
  contact.email = emailInput.value.trim().toLowerCase();
  contact.phone = phoneInput.value.trim();
  contact.company = companyInput.value.trim();
  contact.notes = notesInput.value.trim();

  saveContacts();
  renderContacts();
  resetForm();
}

function deleteContact(id) {
  if (!confirm('Supprimer ce contact ?')) return;
  contacts = contacts.filter(c => c.id !== id);
  saveContacts();
  renderContacts();
}

function getInitials(firstName, lastName) {
  const f = (firstName || '').trim()[0] || '';
  const l = (lastName || '').trim()[0] || '';
  return (f + l).toUpperCase() || '?';
}

function getAvatarColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 60%, 50%)`;
}

function getVisibleContacts() {
  let visible = contacts.slice();

  if (currentSearch) {
    const q = currentSearch;
    visible = visible.filter(c =>
      c.firstName.toLowerCase().includes(q) ||
      c.lastName.toLowerCase().includes(q) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.company && c.company.toLowerCase().includes(q)) ||
      (c.phone && c.phone.toLowerCase().includes(q))
    );
  }

  visible.sort((a, b) => {
    if (currentSort === 'createdAt') return b.createdAt - a.createdAt;
    const key = currentSort;
    const va = (a[key] || '').toLowerCase();
    const vb = (b[key] || '').toLowerCase();
    return va.localeCompare(vb);
  });

  return visible;
}

function buildContactElement(contact) {
  const li = document.createElement('li');
  li.className = 'contact-item';

  const header = document.createElement('div');
  header.className = 'contact-header';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.style.background = getAvatarColor(contact.firstName + contact.lastName);
  avatar.textContent = getInitials(contact.firstName, contact.lastName);
  header.appendChild(avatar);

  const nameWrap = document.createElement('div');
  const name = document.createElement('div');
  name.className = 'contact-name';
  name.textContent = `${contact.firstName} ${contact.lastName}`;
  nameWrap.appendChild(name);

  if (contact.company) {
    const company = document.createElement('div');
    company.className = 'contact-company';
    company.textContent = contact.company;
    nameWrap.appendChild(company);
  }

  header.appendChild(nameWrap);
  li.appendChild(header);

  const details = document.createElement('div');
  details.className = 'contact-details';

  if (contact.email) {
    const emailEl = document.createElement('span');
    emailEl.className = 'contact-detail';
    emailEl.textContent = contact.email;
    details.appendChild(emailEl);
  }

  if (contact.phone) {
    const phoneEl = document.createElement('span');
    phoneEl.className = 'contact-detail';
    phoneEl.textContent = contact.phone;
    details.appendChild(phoneEl);
  }

  if (details.children.length > 0) {
    li.appendChild(details);
  }

  if (contact.notes) {
    const notesEl = document.createElement('div');
    notesEl.className = 'contact-notes';
    notesEl.textContent = contact.notes;
    li.appendChild(notesEl);
  }

  const actions = document.createElement('div');
  actions.className = 'contact-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'icon-btn';
  editBtn.textContent = 'Modifier';
  editBtn.addEventListener('click', () => enterEditMode(contact));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'icon-btn danger';
  deleteBtn.textContent = 'Supprimer';
  deleteBtn.addEventListener('click', () => deleteContact(contact.id));

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);
  li.appendChild(actions);

  return li;
}

function renderContacts() {
  const visible = getVisibleContacts();
  contactList.innerHTML = '';

  if (visible.length === 0) {
    emptyState.hidden = false;
    emptyState.textContent = currentSearch
      ? `Aucun résultat pour "${searchInput.value.trim()}"`
      : 'Aucun contact';
  } else {
    emptyState.hidden = true;
  }

  const fragment = document.createDocumentFragment();
  visible.forEach(c => fragment.appendChild(buildContactElement(c)));
  contactList.appendChild(fragment);

  counter.textContent = contacts.length;
  shownCount.textContent = visible.length;
}

function exportContacts() {
  if (contacts.length === 0) {
    alert('Aucun contact à exporter.');
    return;
  }

  const data = JSON.stringify(contacts, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  const date = new Date().toISOString().split('T')[0];
  a.download = `contacts_${date}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importContacts(file) {
  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!Array.isArray(parsed)) {
        alert('Le fichier doit contenir un tableau de contacts.');
        return;
      }

      const valid = parsed.filter(c =>
        c && typeof c.firstName === 'string' &&
        typeof c.lastName === 'string'
      ).map(c => ({
        id: c.id || generateId(),
        firstName: c.firstName,
        lastName: c.lastName,
        email: typeof c.email === 'string' ? c.email : '',
        phone: typeof c.phone === 'string' ? c.phone : '',
        company: typeof c.company === 'string' ? c.company : '',
        notes: typeof c.notes === 'string' ? c.notes : '',
        createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
      }));

      if (valid.length === 0) {
        alert('Aucun contact valide dans le fichier.');
        return;
      }

      const existingIds = new Set(contacts.map(c => c.id));
      const newContacts = valid.filter(c => !existingIds.has(c.id));

      contacts = [...contacts, ...newContacts];
      saveContacts();
      renderContacts();
      alert(`${newContacts.length} contact(s) importé(s).`);
    } catch (err) {
      alert('Fichier JSON invalide.');
    }
  };

  reader.onerror = () => alert('Erreur lors de la lecture du fichier.');
  reader.readAsText(file);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (editingId) {
    updateContact(editingId);
  } else {
    addContact();
  }
});

cancelBtn.addEventListener('click', exitEditMode);

firstNameInput.addEventListener('input', () => validateFirstName(true));
firstNameInput.addEventListener('blur', () => validateFirstName());
lastNameInput.addEventListener('input', () => validateLastName(true));
lastNameInput.addEventListener('blur', () => validateLastName());
emailInput.addEventListener('input', () => validateEmail(true));
emailInput.addEventListener('blur', () => validateEmail());
phoneInput.addEventListener('input', () => validatePhone(true));
phoneInput.addEventListener('blur', () => validatePhone());
companyInput.addEventListener('input', () => validateCompany(true));
companyInput.addEventListener('blur', () => validateCompany());

searchInput.addEventListener('input', debounce(() => {
  currentSearch = searchInput.value.trim().toLowerCase();
  renderContacts();
}, 150));

sortSelect.addEventListener('change', () => {
  currentSort = sortSelect.value;
  renderContacts();
});

exportBtn.addEventListener('click', exportContacts);

importInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    importContacts(file);
    importInput.value = '';
  }
});

function init() {
  contacts = loadContacts();
  renderContacts();
  firstNameInput.focus();
}

init();