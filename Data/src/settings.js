// Get user settings
function getUserSettings() {
  const storedSettings = localStorage.getItem("userSettings");

  return storedSettings ? JSON.parse(storedSettings) : null;
}

// Set user settings
function setUserSettings(settings) {
  localStorage.setItem("userSettings", JSON.stringify(settings));
}

function CheckBoxTooltips() {
  closeTooltips();
  updateUserSettings({
    tooltipselectable: checkboxTooltip.checked,
    isolateNumber: checkboxNumbers.checked,
    showBeta: showBetaTooltip.checked,
      showSecretSpells: showSecretSpells.checked,
    language: languageSelect.value
  });
}

function SwitchToBeta() {
    updateUserSettings({
        tooltipselectable: checkboxTooltip.checked,
        isolateNumber: checkboxNumbers.checked,
        showBeta: showBetaTooltip.checked,
      showSecretSpells: showSecretSpells.checked,
        language: languageSelect.value
    });
    location.reload();
}

// Update user settings
function updateUserSettings(updatedSettings) {
  const currentSettings = getUserSettings();
  if (currentSettings) {
    const newSettings = {
      ...currentSettings,
      ...updatedSettings
    };
    setUserSettings(newSettings);
  }
}
