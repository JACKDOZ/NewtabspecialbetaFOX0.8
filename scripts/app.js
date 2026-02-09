/**
 * Juan Valenzuela - New Tab Extension v1.0.0
 * Sistema unificado para Firefox (sin ES6 modules)
 * Beta v0.9
 */

// ============================================
// LICENCIAS
// ============================================
const LICENCIAS = {
  "tester1@gmail.com": "JVBETA-00149",
  "tester2@gmail.com": "JVBETA-00238",
  "tester3@gmail.com": "JVBETA-00327",
  "juan.valenzuela@test.com": "JVBETA-00416"
};

// ============================================
// STORAGE
// ============================================
const DEFAULT_SETTINGS = {
  showClock: true,
  showDate: true,
  showSearch: true,
  showQuickLinks: true,
  overlayOpacity: 0,
  language: 'es',
  quickLinks: [
    { name: "Google", url: "https://www.google.com" },
    { name: "YouTube", url: "https://www.youtube.com" },
    { name: "GitHub", url: "https://www.github.com" },
    { name: "Reddit", url: "https://www.reddit.com" },
    { name: "Notion", url: "https://www.notion.so" },
    { name: "Discord", url: "https://www.discord.com" }
  ]
};

function getSettings() {
  return new Promise(resolve => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, resolve);
  });
}

function saveSettings(settings) {
  return new Promise(resolve => {
    chrome.storage.sync.set(settings, resolve);
  });
}

// ============================================
// TRANSLATIONS
// ============================================
const translationsCache = {};

async function loadTranslations(lang) {
  lang = lang || 'es';
  if (translationsCache[lang]) {
    return translationsCache[lang];
  }

  try {
    const url = chrome.runtime.getURL('leng/' + lang + '/messages.json');
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to load translations for ' + lang);
    }
    const data = await response.json();
    translationsCache[lang] = data;
    return data;
  } catch (error) {
    console.warn('Error loading translations for ' + lang + ':', error.message);
    if (lang !== 'es') {
      return loadTranslations('es');
    }
    return {};
  }
}

async function applyTranslations(lang) {
  lang = lang || 'es';
  const translations = await loadTranslations(lang);
  
  document.documentElement.lang = lang;

  const translationMap = {
    'settings-title': 'settings_title',
    'section-language': 'language_selector_label',
    'section-elements': 'section_elements',
    'setting-clock-label': 'setting_clock',
    'setting-date-label': 'setting_date',
    'setting-search-label': 'setting_search',
    'setting-quick-links-label': 'setting_quick_links',
    'section-background': 'section_background',
    'setting-overlay-opacity-label': 'setting_overlay_opacity',
    'button-change-background': 'button_change_background',
    'button-reset-background': 'button_reset_background',
    'settings-close': 'settings_close'
  };

  Object.entries(translationMap).forEach(function(entry) {
    const elementId = entry[0];
    const translationKey = entry[1];
    const element = document.getElementById(elementId);
    if (element && translations[translationKey]) {
      element.textContent = translations[translationKey].message;
    }
  });

  const searchInput = document.getElementById('search-input');
  if (searchInput && translations.search_placeholder) {
    searchInput.placeholder = translations.search_placeholder.message;
  }

  const quickLinksContainer = document.getElementById('quick-links');
  if (quickLinksContainer && quickLinksContainer.children.length === 0 && translations.default_link_google) {
    const defaultLinks = [
      { id: 'default_link_google', url: 'https://www.google.com' },
      { id: 'default_link_youtube', url: 'https://www.youtube.com' },
      { id: 'default_link_github', url: 'https://www.github.com' },
      { id: 'default_link_reddit', url: 'https://www.reddit.com' },
      { id: 'default_link_notion', url: 'https://www.notion.so' },
      { id: 'default_link_discord', url: 'https://www.discord.com' }
    ];

    defaultLinks.forEach(function(link) {
      if (translations[link.id]) {
        const linkElement = document.createElement('a');
        linkElement.href = link.url;
        linkElement.className = 'quick-link';
        linkElement.textContent = translations[link.id].message;
        linkElement.addEventListener('click', function(e) {
          e.preventDefault();
          chrome.tabs.create({ url: link.url });
        });
        quickLinksContainer.appendChild(linkElement);
      }
    });
  }
}

// ============================================
// MODULES
// ============================================
function applyModules(settings) {
  function toggle(selector, enabled) {
    const el = document.querySelector(selector);
    if (el) el.style.display = enabled ? '' : 'none';
  }

  toggle('#clock', settings.showClock);
  toggle('#date', settings.showDate);
  toggle('#search-box', settings.showSearch);
  toggle('#quick-links', settings.showQuickLinks);
}

// ============================================
// CLOCK
// ============================================
function initClock(lang) {
  lang = lang || 'es';
  const clock = document.getElementById('clock');
  const date = document.getElementById('date');
  
  const langMap = {
    'es': 'es-ES',
    'en': 'en-US',
    'fr': 'fr-FR',
    'ja': 'ja-JP',
    'zh': 'zh-CN'
  };
  
  const locale = langMap[lang] || 'es-ES';

  function update() {
    const now = new Date();
    if (clock) {
      clock.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    }
    
    if (date) {
      date.textContent = now.toLocaleDateString(locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
  }

  update();
  setInterval(update, 1000);
}

// ============================================
// SEARCH
// ============================================
function initSearch() {
  const input = document.getElementById('search-input');
  if (!input) return;
  
  function isURL(text) {
    return text.includes('.') && !text.includes(' ');
  }

  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;

      if (isURL(q)) {
        chrome.tabs.create({ url: q.startsWith('http') ? q : 'https://' + q });
      } else {
        chrome.tabs.create({ url: 'https://www.google.com/search?q=' + encodeURIComponent(q) });
      }
      input.value = '';
    }
  });
}

// ============================================
// BETA LOCK
// ============================================
function initBetaLock() {
  return new Promise(function(resolve) {
    chrome.storage.local.get(['betaUnlocked', 'userEmail'], function(result) {
      const betaUnlocked = result.betaUnlocked;
      const userEmail = result.userEmail;
      
      if (betaUnlocked && userEmail && LICENCIAS[userEmail]) {
        resolve(true);
        return;
      }
      
      showBetaModal(resolve);
    });
  });
}

function showBetaModal(resolve) {
  const modal = document.getElementById('beta-lock-modal');
  if (modal) {
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    
    setTimeout(function() {
      const emailInput = document.getElementById('beta-email-input');
      if (emailInput) emailInput.focus();
    }, 100);
  }

  const submitBtn = document.getElementById('beta-submit');
  const emailInput = document.getElementById('beta-email-input');
  const codeInput = document.getElementById('beta-code-input');
  const errorEl = document.getElementById('beta-error');

  if (submitBtn && emailInput && codeInput && errorEl) {
    submitBtn.onclick = function() {
      validateCredentials(emailInput.value.trim(), codeInput.value.trim(), errorEl, resolve);
    };
    codeInput.onkeypress = function(e) {
      if (e.key === 'Enter') {
        validateCredentials(emailInput.value.trim(), codeInput.value.trim(), errorEl, resolve);
      }
    };
  }
}

function validateCredentials(email, code, errorEl, resolve) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showError(errorEl, 'Email inválido. Por favor ingresa un email válido.');
    return;
  }

  const codeRegex = /^JVBETA-(\d{5})$/;
  const codeMatch = code.match(codeRegex);
  
  if (!codeMatch) {
    showError(errorEl, 'Formato de código inválido. Usa: JVBETA-XXXXX');
    return;
  }

  if (!LICENCIAS[email]) {
    showError(errorEl, 'Email no registrado. Solicita acceso desde la web oficial.');
    return;
  }

  if (LICENCIAS[email].toUpperCase() !== code.toUpperCase()) {
    showError(errorEl, 'Código incorrecto para este email. Verifica tus datos.');
    return;
  }

  chrome.storage.local.set({
    betaUnlocked: true,
    userEmail: email.toLowerCase()
  }, function() {
    hideBetaModal(resolve);
  });
}

function hideBetaModal(resolve) {
  const modal = document.getElementById('beta-lock-modal');
  if (modal) {
    modal.style.opacity = '0';
    setTimeout(function() {
      modal.style.display = 'none';
      document.body.style.overflow = '';
      resolve(true);
    }, 300);
  } else {
    resolve(true);
  }
}

function showError(element, message) {
  element.textContent = message;
  element.style.opacity = '0';
  setTimeout(function() {
    element.style.opacity = '1';
  }, 10);
}

// ============================================
// BACKGROUND MANAGER
// ============================================
const MAX_INLINE_FILE_SIZE = 2 * 1024 * 1024;
const DEFAULT_VIDEO = 'assets/background.mp4';
let currentObjectURL = null;

function revokeCurrentObjectURL() {
  if (currentObjectURL) {
    try { URL.revokeObjectURL(currentObjectURL); } catch (e) {}
    currentObjectURL = null;
  }
}

function getVideoElement() {
  return document.getElementById('background-video');
}

function getImageElement() {
  return document.getElementById('background-image');
}

function getInputElement() {
  return document.getElementById('background-input');
}

function getButtonElement() {
  return document.getElementById('change-background');
}

function getInfoMessageElement() {
  return document.getElementById('info-message');
}

function applyBackgroundWithDataUrl(type, dataUrl) {
  revokeCurrentObjectURL();
  const video = getVideoElement();
  const image = getImageElement();
  const infoMessage = getInfoMessageElement();
  
  if (type === 'video') {
    if (image) image.style.display = 'none';
    if (video) {
      video.src = dataUrl;
      video.style.display = 'block';
      video.load();
      video.play().catch(function() {});
    }
  } else {
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.style.display = 'none';
    }
    if (image) {
      image.style.backgroundImage = 'url(' + dataUrl + ')';
      image.style.display = 'block';
    }
  }
  
  if (infoMessage) infoMessage.style.display = 'none';
}

function applyBackgroundWithBlob(type, blob) {
  revokeCurrentObjectURL();
  if (!blob) return;
  
  const video = getVideoElement();
  const image = getImageElement();
  const infoMessage = getInfoMessageElement();
  const url = URL.createObjectURL(blob);
  currentObjectURL = url;
  
  if (type === 'video') {
    if (image) image.style.display = 'none';
    if (video) {
      video.src = url;
      video.style.display = 'block';
      video.load();
      video.play().catch(function() {});
    }
  } else {
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.style.display = 'none';
    }
    if (image) {
      image.style.backgroundImage = 'url(' + url + ')';
      image.style.display = 'block';
    }
  }
  
  if (infoMessage) infoMessage.style.display = 'none';
}

function applyBackgroundDefault() {
  revokeCurrentObjectURL();
  const video = getVideoElement();
  const image = getImageElement();
  
  if (video) {
    video.src = DEFAULT_VIDEO;
    video.style.display = 'block';
    video.load();
    video.play().catch(function() {});
  }
  if (image) image.style.display = 'none';
}

function openDb() {
  return new Promise(function(resolve, reject) {
    const req = indexedDB.open('zen_bg_db', 1);
    req.onupgradeneeded = function(evt) {
      const db = evt.target.result;
      if (!db.objectStoreNames.contains('files')) {
        db.createObjectStore('files');
      }
    };
    req.onsuccess = function() { resolve(req.result); };
    req.onerror = function() { reject(req.error); };
  });
}

async function putBlobToIDB(key, blob) {
  const db = await openDb();
  return new Promise(function(resolve, reject) {
    const tx = db.transaction('files', 'readwrite');
    const store = tx.objectStore('files');
    const putReq = store.put(blob, key);
    putReq.onsuccess = function() {
      tx.oncomplete = function() { db.close(); resolve(); };
    };
    putReq.onerror = function() { db.close(); reject(putReq.error); };
  });
}

async function getBlobFromIDB(key) {
  const db = await openDb();
  return new Promise(function(resolve, reject) {
    const tx = db.transaction('files', 'readonly');
    const store = tx.objectStore('files');
    const getReq = store.get(key);
    getReq.onsuccess = function() { db.close(); resolve(getReq.result || null); };
    getReq.onerror = function() { db.close(); reject(getReq.error); };
  });
}

async function deleteBlobFromIDB(key) {
  const db = await openDb();
  return new Promise(function(resolve, reject) {
    const tx = db.transaction('files', 'readwrite');
    const store = tx.objectStore('files');
    const delReq = store.delete(key);
    delReq.onsuccess = function() { tx.oncomplete = function() { db.close(); resolve(); }; };
    delReq.onerror = function() { db.close(); reject(delReq.error); };
  });
}

async function saveBackgroundFromFile(file) {
  const isVideo = file.type.startsWith('video');
  try {
    if (file.size <= MAX_INLINE_FILE_SIZE) {
      return new Promise(function(resolve, reject) {
        const reader = new FileReader();
        reader.onload = function() {
          const dataUrl = reader.result;
          chrome.storage.local.set({
            background: { type: isVideo ? 'video' : 'image', source: 'dataUrl', dataUrl: dataUrl }
          }, function() {
            if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
            else resolve({ kind: 'dataUrl', dataUrl: dataUrl });
          });
        };
        reader.onerror = function() { reject(reader.error); };
        reader.readAsDataURL(file);
      });
    } else {
      const key = 'background';
      await putBlobToIDB(key, file);
      return new Promise(function(resolve, reject) {
        chrome.storage.local.set({
          background: { type: isVideo ? 'video' : 'image', source: 'indexedDB', id: key, mime: file.type }
        }, function() {
          if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
          else resolve({ kind: 'indexedDB', id: key });
        });
      });
    }
  } catch (err) {
    console.error('Error saving background:', err);
    throw err;
  }
}

async function loadBackgroundInternal() {
  return new Promise(function(resolve) {
    chrome.storage.local.get('background', async function(res) {
      const bg = res.background;
      const infoMessage = getInfoMessageElement();
      
      if (!bg) {
        applyBackgroundDefault();
        if (infoMessage) infoMessage.style.display = 'block';
        return resolve({ applied: 'default' });
      }
      
      try {
        if (bg.source === 'dataUrl') {
          applyBackgroundWithDataUrl(bg.type, bg.dataUrl);
          if (infoMessage) infoMessage.style.display = 'none';
          return resolve({ applied: 'dataUrl' });
        } else if (bg.source === 'indexedDB') {
          const blob = await getBlobFromIDB(bg.id);
          if (blob) {
            applyBackgroundWithBlob(bg.type, blob);
            if (infoMessage) infoMessage.style.display = 'none';
            return resolve({ applied: 'indexedDB' });
          } else {
            console.warn('IndexedDB blob not found, falling back to default');
            applyBackgroundDefault();
            if (infoMessage) infoMessage.style.display = 'block';
            return resolve({ applied: 'default' });
          }
        } else {
          applyBackgroundDefault();
          if (infoMessage) infoMessage.style.display = 'block';
          return resolve({ applied: 'default' });
        }
      } catch (err) {
        console.error('Error loading background:', err);
        applyBackgroundDefault();
        if (infoMessage) infoMessage.style.display = 'block';
        return resolve({ applied: 'default', error: err });
      }
    });
  });
}

function loadBackground() {
  return loadBackgroundInternal();
}

async function clearBackground() {
  chrome.storage.local.remove('background', function() {
    deleteBlobFromIDB('background').catch(function() {});
    applyBackgroundDefault();
    const infoMessage = getInfoMessageElement();
    if (infoMessage) infoMessage.style.display = 'block';
  });
}

function initBackgroundEvents() {
  const button = getButtonElement();
  const input = getInputElement();
  const infoMessageButton = document.getElementById('info-message-button');
  const settingsButton = document.getElementById('settings-button');
  const settingsPanel = document.getElementById('settings-panel');
  const settingsClose = document.getElementById('settings-close');
  
  if (button && input) {
    button.addEventListener('click', function() { input.click(); });
    input.addEventListener('change', async function() {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        const result = await saveBackgroundFromFile(file);
        if (result && result.kind === 'dataUrl') {
          applyBackgroundWithDataUrl(file.type.startsWith('video') ? 'video' : 'image', result.dataUrl);
        } else if (result && result.kind === 'indexedDB') {
          const blob = await getBlobFromIDB(result.id);
          if (blob) applyBackgroundWithBlob(file.type.startsWith('video') ? 'video' : 'image', blob);
        }
      } catch (err) {
        console.error('No se pudo guardar el background seleccionado:', err);
        applyBackgroundDefault();
      }
    });
  }
  
  if (infoMessageButton && settingsPanel) {
    infoMessageButton.addEventListener('click', function(e) {
      e.stopPropagation();
      settingsPanel.classList.add('show');
      settingsPanel.setAttribute('aria-hidden', 'false');
    });
  }
  
  if (settingsPanel && settingsButton) {
    document.addEventListener('click', function(e) {
      if (settingsPanel.classList.contains('show') && 
          !settingsPanel.contains(e.target) && 
          e.target !== settingsButton && 
          e.target !== infoMessageButton) {
        settingsPanel.classList.remove('show');
        settingsPanel.setAttribute('aria-hidden', 'true');
      }
    });
  }
  
  if (settingsPanel) {
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && settingsPanel.classList.contains('show')) {
        settingsPanel.classList.remove('show');
        settingsPanel.setAttribute('aria-hidden', 'true');
      }
    });
  }
  
  if (settingsClose && settingsPanel) {
    settingsClose.addEventListener('click', function(e) {
      e.stopPropagation();
      settingsPanel.classList.remove('show');
      settingsPanel.setAttribute('aria-hidden', 'true');
    });
  }
}

// ============================================
// SETTINGS
// ============================================
async function initSettings() {
  const panel = document.getElementById('settings-panel');
  const button = document.getElementById('settings-button');
  const closeBtn = document.getElementById('settings-close');
  if (!panel || !button) return;
  
  const checkboxes = panel.querySelectorAll('input[type="checkbox"][data-setting]');
  const overlayRange = document.getElementById('overlay-range');
  const resetBgBtn = document.getElementById('reset-background');
  const languageSelector = document.getElementById('language-selector');

  const settings = await getSettings();

  if (languageSelector) {
    languageSelector.value = settings.language || 'es';
    languageSelector.addEventListener('change', async function() {
      settings.language = languageSelector.value;
      await saveSettings(settings);
      applyTranslations(settings.language);
      location.reload();
    });
  }

  checkboxes.forEach(function(cb) {
    const key = cb.dataset.setting;
    cb.checked = Boolean(settings[key]);
  });

  if (overlayRange) {
    overlayRange.value = Math.round((settings.overlayOpacity || 0) * 100); 
    applyOverlayOpacity(settings.overlayOpacity);
    updateRangeZeroClass(overlayRange);
  }

  button.addEventListener('click', function(e) {
    e.stopPropagation();
    panel.classList.toggle('show');
    panel.setAttribute('aria-hidden', !panel.classList.contains('show'));
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      closePanel();
    });
  }

  document.addEventListener('click', function(e) {
    if (panel.classList.contains('show') && !panel.contains(e.target) && e.target !== button) {
      closePanel();
    }
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && panel.classList.contains('show')) closePanel();
  });

  checkboxes.forEach(function(cb) {
    cb.addEventListener('change', async function() {
      const key = cb.dataset.setting;
      settings[key] = cb.checked;
      await saveSettings(settings);
      applyModules(settings);
    });
  });

  if (overlayRange) {
    overlayRange.addEventListener('input', async function() {
      const value = Math.max(0, Math.min(100, Number(overlayRange.value) || 0)) / 100;
      settings.overlayOpacity = value;
      applyOverlayOpacity(value);
      updateRangeZeroClass(overlayRange);
      await saveSettings(settings);
    });
  }

  if (resetBgBtn) {
    resetBgBtn.addEventListener('click', async function() {
      try {
        if (typeof clearBackground === 'function') {
          await clearBackground();
        } else {
          chrome.storage.local.remove('background');
        }
        closePanel();
      } catch (e) {
        console.error('Error al resetear fondo:', e);
      }
    });
  }

  function closePanel() { 
    panel.classList.remove('show');
    panel.setAttribute('aria-hidden', 'true');
  }
}

function applyOverlayOpacity(value) {
  const overlay = document.querySelector('.overlay');
  if (!overlay) return;
  const v = Math.max(0, Math.min(1, Number(value) || 0));
  overlay.style.background = v === 0 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,' + v + ')';
}

function updateRangeZeroClass(rangeEl) {
  if (!rangeEl) return;
  rangeEl.classList.toggle('range-zero', Number(rangeEl.value) === 0);
}

// ============================================
// QUICK LINKS
// ============================================
async function initQuickLinks() {
  const container = document.getElementById('quick-links');
  if (!container) return;
  
  const settings = await getSettings();
  const links = settings.quickLinks || [];

  // Limpiar container de forma segura
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }

  links.forEach(function(link, index) {
    const linkItem = document.createElement('div');
    linkItem.className = 'quick-link-item';
    linkItem.dataset.index = index;

    // Crear enlace de forma segura
    const linkAnchor = document.createElement('a');
    linkAnchor.href = link.url;
    linkAnchor.className = 'quick-link';
    linkAnchor.textContent = link.name;

    // Crear botón de edición de forma segura
    const editBtn = document.createElement('button');
    editBtn.className = 'edit-quick-link';
    editBtn.setAttribute('aria-label', 'Editar enlace');
    
    // Crear SVG de forma segura
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    
    const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path1.setAttribute('d', 'M12 20h9');
    
    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z');
    
    svg.appendChild(path1);
    svg.appendChild(path2);
    editBtn.appendChild(svg);

    linkItem.appendChild(linkAnchor);
    linkItem.appendChild(editBtn);

    container.appendChild(linkItem);

    editBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      showEditModal(index, link.name, link.url, settings.language);
    });
  });
}

async function showEditModal(index, currentName, currentUrl, lang) {
  const translations = await loadTranslations(lang);
  
  let modal = document.getElementById('quick-link-edit-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'quick-link-edit-modal';
    modal.className = 'quick-link-modal';
    document.body.appendChild(modal);
  }

  function t(key, fallback) {
    const val = translations[key];
    return val && val.message ? val.message : fallback;
  }

  // Limpiar modal anterior
  while (modal.firstChild) {
    modal.removeChild(modal.firstChild);
  }

  // Crear estructura del modal de forma segura
  const modalContent = document.createElement('div');
  modalContent.className = 'quick-link-modal-content';

  // Header
  const modalHeader = document.createElement('div');
  modalHeader.className = 'quick-link-modal-header';
  
  const headerTitle = document.createElement('h3');
  headerTitle.textContent = t('modal_edit_link_title', 'Editar enlace rápido');
  
  const closeBtn = document.createElement('button');
  closeBtn.className = 'quick-link-modal-close';
  closeBtn.setAttribute('aria-label', t('modal_close', 'Cerrar'));
  closeBtn.textContent = '\u00d7';
  
  modalHeader.appendChild(headerTitle);
  modalHeader.appendChild(closeBtn);

  // Body
  const modalBody = document.createElement('div');
  modalBody.className = 'quick-link-modal-body';

  // Campo Nombre
  const nameGroup = document.createElement('div');
  nameGroup.className = 'quick-link-form-group';
  
  const nameLabel = document.createElement('label');
  nameLabel.setAttribute('for', 'quick-link-name');
  nameLabel.textContent = t('modal_label_name', 'Nombre');
  
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.id = 'quick-link-name';
  nameInput.className = 'quick-link-input';
  nameInput.value = currentName;
  
  nameGroup.appendChild(nameLabel);
  nameGroup.appendChild(nameInput);

  // Campo URL
  const urlGroup = document.createElement('div');
  urlGroup.className = 'quick-link-form-group';
  
  const urlLabel = document.createElement('label');
  urlLabel.setAttribute('for', 'quick-link-url');
  urlLabel.textContent = t('modal_label_url', 'URL');
  
  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.id = 'quick-link-url';
  urlInput.className = 'quick-link-input';
  urlInput.value = currentUrl;
  
  urlGroup.appendChild(urlLabel);
  urlGroup.appendChild(urlInput);

  modalBody.appendChild(nameGroup);
  modalBody.appendChild(urlGroup);

  // Footer
  const modalFooter = document.createElement('div');
  modalFooter.className = 'quick-link-modal-footer';
  
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'quick-link-btn quick-link-btn-cancel';
  cancelBtn.textContent = t('modal_button_cancel', 'Cancelar');
  
  const saveBtn = document.createElement('button');
  saveBtn.className = 'quick-link-btn quick-link-btn-save';
  saveBtn.textContent = t('modal_button_save', 'Guardar');
  
  modalFooter.appendChild(cancelBtn);
  modalFooter.appendChild(saveBtn);

  // Armar modal
  modalContent.appendChild(modalHeader);
  modalContent.appendChild(modalBody);
  modalContent.appendChild(modalFooter);
  modal.appendChild(modalContent);

  modal.classList.add('show');

  function closeModal() { modal.classList.remove('show'); }

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', function(e) {
    if (e.target === modal) closeModal();
  });

  saveBtn.addEventListener('click', async function() {
    const newName = nameInput.value.trim();
    const newUrl = urlInput.value.trim();

    if (newName && newUrl) {
      const settings = await getSettings();
      const links = settings.quickLinks || [];
      links[index] = { name: newName, url: newUrl };
      settings.quickLinks = links;
      await saveSettings(settings);
      initQuickLinks();
      closeModal();
    }
  });

  setTimeout(function() { nameInput.focus(); }, 100);
}

// ============================================
// INICIALIZACIÓN
// ============================================
document.addEventListener('DOMContentLoaded', async function() {
  try {
    const unlocked = await initBetaLock();
    
    if (unlocked) {
      const settings = await getSettings();
      await applyTranslations(settings.language);
      applyModules(settings);
      initClock(settings.language);
      initSearch();
      initSettings();
      initQuickLinks();
      loadBackground();
      initBackgroundEvents();
    }
  } catch (error) {
    console.error('Error initializing app:', error);
  }
});
