chrome.runtime.onInstalled.addListener(() => {
  console.log("Web Scraper extension installed!");
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Message reçu :", message); // Vérifie que le message est bien reçu
  if (message.action === "openSignIn") {
    chrome.tabs.create({ url: 'http://localhost:5174/signin' });
  }
});


chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Message reçu :", message); // Vérifie que le message est bien reçu
  if (message.action === "openContent") {
    chrome.tabs.create({ url: 'http://localhost:5174/posts-feed' });
  }
});

chrome.cookies.get(
  { url: "http://localhost:5000", name: "access_token" },
  function(cookie) {
    console.log("Access token from cookie:", cookie?.value);
  }
);

