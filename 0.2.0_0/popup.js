(() => {
    'use strict';

    const COOKIE_PREF_KEY = 'mhtSaveCookiesEnabled';
    const saveButton = document.getElementById('save-page');
    const cookieSwitch = document.getElementById('save-cookies');

    if (!saveButton || !cookieSwitch) return;

    let initialized = false;
    let storageAvailable = true;

    saveButton.disabled = true;
    cookieSwitch.disabled = true;

    async function loadPreferences() {
        try {
            const stored = await chrome.storage.local.get({ [COOKIE_PREF_KEY]: true });
            cookieSwitch.checked = stored[COOKIE_PREF_KEY] !== false;
        } catch (error) {
            storageAvailable = false;
            cookieSwitch.checked = true;
            console.error('SaveAsMHT: could not read popup preferences', error);
        } finally {
            initialized = true;
            cookieSwitch.disabled = !storageAvailable;
            saveButton.disabled = false;
        }
    }

    cookieSwitch.addEventListener('change', async function () {
        if (!initialized || !storageAvailable) return;

        const requestedValue = cookieSwitch.checked;
        cookieSwitch.disabled = true;
        saveButton.disabled = true;

        try {
            await chrome.storage.local.set({ [COOKIE_PREF_KEY]: requestedValue });
        } catch (error) {
            cookieSwitch.checked = !requestedValue;
            console.error('SaveAsMHT: could not store cookie preference', error);
        } finally {
            cookieSwitch.disabled = false;
            saveButton.disabled = false;
        }
    });

    saveButton.addEventListener('click', async function () {
        if (!initialized || saveButton.disabled) return;

        saveButton.disabled = true;
        cookieSwitch.disabled = true;

        try {
            if (storageAvailable) {
                await chrome.storage.local.set({ [COOKIE_PREF_KEY]: cookieSwitch.checked });
            }
        } catch (error) {
            console.error('SaveAsMHT: could not persist cookie preference before saving', error);
        }

        try {
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tabs || !tabs[0] || tabs[0].id == null) {
                throw new Error('No active tab to save');
            }
            const request = chrome.runtime.sendMessage({ type: 'MHT_SAVE_ACTIVE_TAB', tab: tabs[0] });
            if (request && typeof request.catch === 'function') {
                request.catch(error => console.error('SaveAsMHT: could not start save request', error));
            }
        } catch (error) {
            console.error('SaveAsMHT: could not start save request', error);
        }

        window.close();
    });

    loadPreferences();
})();