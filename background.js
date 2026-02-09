// Escuchar instalación
chrome.runtime.onInstalled.addListener(() => {
    console.log('Zen Browser New Tab instalado');
});

// Manejar actualizaciones
chrome.runtime.onUpdateAvailable.addListener(() => {
    chrome.runtime.reload();
});