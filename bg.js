// Flytskjema for tag-sett – bakgrunn.
// Ikonet åpner popup.html (forklaring, hvilket kurs, «Generer flytskjema»); popup.js kjører les.js i Canvas-fanen.
// Når lesingen er ferdig, sender les.js «aapne», og flytskjemaet åpnes i en ny fane (flyt.html).

chrome.runtime.onMessage.addListener((m, avsender) => {
  if (m && m.type === "aapne" && m.key) {
    chrome.tabs.create({
      url: chrome.runtime.getURL("flyt.html?k=" + encodeURIComponent(m.key)),
      index: avsender.tab ? avsender.tab.index + 1 : undefined
    });
  }
});
