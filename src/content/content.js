
// Configuration des sélecteurs pour chaque plateforme
platformConfigs = {
  linkedin: {
    postSelector: 'div.fie-impression-container', // Sélecteur pour un post LinkedIn
    authorSelector: 'span.visually-hidden',
    textSelector: 'div.feed-shared-update-v2__description',
    imageSelector: 'img.update-components-image__image',
    commentsSelector: 'article.comments-comment-item',
  },
  x: {
    postSelector: 'div.css-175oi2r.r-eqz5dr.r-16y2uox.r-1wbh5a2', // Sélecteur pour un tweet
    authorSelector: 'span.css-1jxf684.r-bcqeeo.r-1ttztb7.r-qvutc0.r-poiln3',
    textSelector: 'div.css-146c3p1.r-bcqeeo.r-1ttztb7.r-qvutc0.r-37j5jr.r-a023e6.r-rjixqe.r-16dba41.r-bnwqim',

    imageSelector: 'img.css-9pa8cd',
    commentsSelector: 'div.css-175oi2r',
  },
  facebook: {
    postSelector: 'div.x1n2onr6.x1ja2u2z.x1jx94hy.x1qpq9i9.xdney7k.xu5ydu1.xt3gfkd.x9f619.xh8yej3.x6ikm8r.x10wlt62.xquyuld',
    authorSelector: 'span.xt0psk2',
    textSelector: 'div.xdj266r.x11i5rnm.xat24cr.x1mh8g0r.x1vvkbs.x126k92a div[dir="auto"]',
    imageSelector: 'img.x1ey2m1c.xds687c.x5yr21d.x10l6tqk.x17qophe.x13vifvy.xh8yej3.xl1xv1r',
    commentsSelector: 'div.html-div.xdj266r.x11i5rnm.xat24cr.x1mh8g0r.xexx8yu.x4uap5.x18d9i69.xkhd6sd',
  }
};


const rows = [];

let selectedPost = null;


// Détecter la plateforme actuelle
function detectPlatform() {
  const hostname = window.location.hostname;
  if (/linkedin\.com/i.test(hostname)) return 'linkedin';
  if (/x\.com/i.test(hostname) || /twitter\.com/i.test(hostname)) return 'x';
  if (/facebook\.com/i.test(hostname)) return 'facebook';
  return null;
}

// Fonction pour capturer les images visibles
function captureVisibleImages() {
  return Array.from(document.querySelectorAll("img"))
    .filter(img => {
      const rect = img.getBoundingClientRect();
      return rect.width > 50 && rect.height > 50 &&
        rect.top >= 0 && rect.left >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <= (window.innerWidth || document.documentElement.clientWidth);
    })
    .map(img => img.src);
}

// Désélectionner le texte
function deselectText() {
  window.getSelection().removeAllRanges();
  console.log("Texte désélectionné.");
}

// Activer le mode de sélection de post
function enablePostSelection() {
  const platform = detectPlatform();
  if (!platform) {
    console.log("Plateforme non prise en charge.");
    return;
  }

  const config = platformConfigs[platform];
  console.log(`Mode de sélection activé pour ${platform}. Cliquez sur un post.`);

  document.addEventListener("click", (event) => handlePostClick(event, config), { once: true });
}


// Gérer le clic sur un post
async function handlePostClick(event, config) {

  const post = event.target.closest(config.postSelector);
  if (post) {

    event.preventDefault();
    event.stopPropagation();


    const author = post.querySelector(config.authorSelector)?.textContent.trim() || "Auteur inconnu";
    let text = post.querySelector(config.textSelector)?.textContent.trim() || "Texte non disponible";
    const image = post.querySelector(config.imageSelector)?.src || "Image non disponible";
    //const comments = Array.from(post.querySelectorAll(config.commentsSelector)).map(comment => comment.textContent.trim()) || null;

    let comments = [];
    if (detectPlatform() === "facebook") {
      comments = Array.from(post.querySelectorAll(config.commentsSelector)).map(comment => comment.textContent.trim()) || null;
    } else if (detectPlatform() === "linkedin") {
      const commentaireNodes = document.querySelectorAll(config.commentsSelector);
      console.log("Commentaire extrait :", commentaireNodes);

      commentaireNodes.forEach(comment => {
        const commentText = comment.querySelector('.comments-comment-item__main-content')?.textContent.trim();
        comments.push(commentText);
      });

      console.log("extractedComments", comments);
    }
    const hashtags = extractHashtags(text);
    text = removeHashtagsFromText(text);
    console.log("Texte sélectionné :", text);
    const rawTitle = await generatePostTitle(text);
    const title = cleanTitle(rawTitle);
    
    if (typeof title !== "string") {
      console.warn("⚠️ Le titre généré n’est pas une chaîne valide :", title);
    }
    console.log("Titre généré :", title);
    chrome.runtime.sendMessage({
      action: "postSelected",
      data: { platform: detectPlatform(), author, text, image, comments, hashtags, title }
    });

    console.log(Array.isArray(hashtags)); // Doit retourner true
    console.log('comments: ', comments.length > 0 ? comments.join(",") : null);// Si vide, mettre null

    console.log("hashtags sélectionné :", hashtags.join(","));
    selectedPost = {
      platform: detectPlatform(),
      author,
      text,
      image,
      comments: comments.length > 0 ? comments.join(",") : null,  // Si vide, mettre null
      hashtags: hashtags.join(","),
      title
    };

    rows.push(selectedPost);


    console.log("Post sélectionné :", { platform: detectPlatform(), author, text, image, comments, hashtags, title });

  } else {
    console.log("Cliquez sur un post.");
  }
}

const cleanTitle = (title) => {
  if (!title) return "Titre non disponible";
  return title.trim().replace(/^"(.*)"$/, '$1');
};
function showPopup(message, type = "success") {
  const existingPopup = document.querySelector(".custom-popup-message");
  if (existingPopup) existingPopup.remove();

  const popup = document.createElement("div");
  popup.className = "custom-popup-message";
  popup.innerText = message;

  Object.assign(popup.style, {
    position: "fixed",
    bottom: "30px",
    left: "30px",
    zIndex: "9999999",
    padding: "14px 20px",
    borderRadius: "8px",
    color: "#fff",
    fontSize: "14px",
    maxWidth: "300px",
    lineHeight: "1.4",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)",
    opacity: "1",
    transition: "all 0.5s ease-in-out",
    backgroundColor:
      type === "success" ? "#28a745" :
        type === "error" ? "#dc3545" :
          "#17a2b8"
  });

  document.body.appendChild(popup);

  setTimeout(() => {
    popup.style.opacity = "0";
    popup.style.transform = "translateY(20px)";
    setTimeout(() => popup.remove(), 500);
  }, 3000);
}





async function saveSelectedPosts() {
  if (!rows || rows.length === 0) {
    showPopup("Aucun post à sauvegarder !", "error");
    return;
  }


  const dataToSend = rows.map(row => ({
    author: row.author,
    selected_text: row.text,
    image_url: row.image,
    comments: row.comments,
    hashtags: row.hashtags,
    title: row.title,
    platform: row.platform,
  }));

  console.log("Données envoyées :", dataToSend);

  try {
    const response = await fetch("http://localhost:5000/scraped-data/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dataToSend, null, 2),
      credentials: "include",
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
    }

    const responseData = await response.text();
    showPopup("Données sauvegardées avec succès ✅", "success");
    createPopup([...rows]);
    console.log("Réponse du serveur :", responseData);

    rows.length = 0;
    selectedPost = null;
  } catch (error) {

    console.error("Erreur lors de l'enregistrement :", error);

    const errorMessage = error.response?.data?.message || error.message;
    console.log("Message d'erreur :", errorMessage);
    if (errorMessage.includes("Erreur HTTP: 500")) {
      showPopup("Session expirée, redirection vers la connexion...", "error");
      chrome.runtime.sendMessage({ action: "openSignIn" });
    } else if (error.status === 401) {
      showPopup("Session expirée, redirection vers la connexion...", "error");
      chrome.runtime.sendMessage({ action: "openSignIn" });
    } else {
      showPopup("Erreur lors de la sauvegarde : " + errorMessage, "error");
      chrome.runtime.sendMessage({ action: "openSignIn" });
    }
  }
}



function extractHashtags(text) {
  const hashtagPattern = /#([\wÀ-ÿ]+(?:[-'’][\wÀ-ÿ]+)*)/g;
  const hashtags = [];
  let match;
  while ((match = hashtagPattern.exec(text))) {
    hashtags.push(match[0]);
  }
  return hashtags;
}

function removeHashtagsFromText(text) {
  text = text.replace(/\bhashtag\b\s*/gi, '').trim();
  text = text.replace(/#([\wÀ-ÿ]+(?:[-'’][\wÀ-ÿ]+)*)/g, '').trim();
  return text.replace(/\s+/g, ' ').trim();
}
function detectLanguage(text) {
  const arabicRegex = /[\u0600-\u06FF]/;
  const frenchWords = ["le", "la", "et", "est", "pour", "avec"];
  const englishWords = ["the", "and", "is", "this", "for", "with"];

  if (arabicRegex.test(text)) return "arabic";
  const lower = text.toLowerCase();
  const frenchMatches = frenchWords.filter(word => lower.includes(word)).length;
  const englishMatches = englishWords.filter(word => lower.includes(word)).length;

  if (frenchMatches > englishMatches) return "french";
  if (englishMatches > frenchMatches) return "english";
  return "french"; // par défaut
}

async function generatePostTitle(text) {
  if (!text || text.trim() === "") {
    return "Titre non disponible";
  }

  const lang = detectLanguage(text);

  let prompt;
  switch (lang) {
    case "french":
      prompt = `Génère un titre court et percutant pour ce post : "${text}"`;
      break;
    case "english":
      prompt = `Generate a short and catchy title for this post: "${text}"`;
      break;
    case "arabic":
      prompt = `اقترح عنوانًا قصيرًا وجذابًا لهذا المنشور: "${text}"`;
      break;
    default:
      prompt = `Génère un titre court et percutant pour ce post : "${text}"`;
  }

  try {
    const response = await fetch("http://localhost:5000/chatbot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: prompt }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Erreur de génération de titre");
    }

    console.log("Réponse du serveur pour le titre :", data);
    return data.response || "Titre non disponible";
  } catch (error) {
    console.error("Erreur génération titre :", error);
    return "Titre non disponible";
  }
}


function generatePostTitlelocal(text) {
  const words = text.split(" ");
  return words.length >= 5 ? words.slice(0, 5).join(" ") : text.length > 0 ? text : "Titre non disponible";
}


chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "enablePostSelection") {
    enablePostSelection();
    sendResponse({ status: "success" });
  } else {
    sendResponse({ status: "unknown_action" });
  }
  return true;
});


function addButtonToPosts() {
  const platform = detectPlatform();
  if (!platform) return;

  const config = platformConfigs[platform];
  if (!config) return;

  const observer = new MutationObserver(() => {
    document.querySelectorAll(config.postSelector).forEach(post => {
      if (!post.querySelector('.my-extension-btn')) {
        createScraperButton(post, platform);
      }
    });
  });

  const targetNode = document.querySelector("main") || document.body;
  observer.observe(targetNode, { childList: true, subtree: true });
}

function createScraperButton(post, platform) {
  let scraperBtn = document.createElement("button");
  scraperBtn.innerText = `🌟Inspired`;
  scraperBtn.className = "my-extension-btn";
  scraperBtn.style.cssText = `
    position: absolute;
    top: 40px;
    right: 10px;
    background-color: #3498db;
    color: white;
    border: none;
    padding: 8px 14px;
    cursor: pointer;
    border-radius: 5px;
    font-size: 14px;
    font-weight: bold;
    box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.2);
    transition: opacity 0.3s ease-in-out;
    opacity: 0;
    pointer-events: none;
  `;

  let selectBtn = document.createElement("button");
  selectBtn.innerText = "✔️ Select";
  selectBtn.className = "action-btn";
  selectBtn.style.cssText = `
    position: absolute;
    top: 90px;
    right: 10px;
    background-color:rgb(245, 245, 245);
    color: black;
    border: none;
    padding: 6px 12px;
    cursor: pointer;
    border-radius: 5px;
    font-size: 14px;
    font-weight: bold;
    opacity: 0;
    transition: opacity 0.3s ease-in-out;
    pointer-events: none;
  `;

  let saveBtn = document.createElement("button");
  saveBtn.innerText = " 💾  Save";
  saveBtn.className = "action-btn";
  saveBtn.style.cssText = `
    position: absolute;
    top: 130px;
    right: 10px;
    background-color:rgb(245, 245, 245);
    color: black;
    border: none;
    padding: 6px 12px;
    cursor: pointer;
    border-radius: 5px;
    font-size: 14px;
    font-weight: bold;
    opacity: 0;
    transition: opacity 0.3s ease-in-out;
    pointer-events: none;
  `;

  let buttonsVisible = false;

  post.addEventListener("mouseenter", () => {
    scraperBtn.style.opacity = "1";
    scraperBtn.style.pointerEvents = "auto";
  });

  post.addEventListener("mouseleave", () => {
    scraperBtn.style.opacity = "0";
    scraperBtn.style.pointerEvents = "none";
    hideActionButtons(); // Cacher aussi les autres boutons
  });

  scraperBtn.addEventListener("click", (e) => {
    e.stopPropagation();

    buttonsVisible = true;

    selectBtn.style.opacity = "1";
    selectBtn.style.pointerEvents = "auto";

    saveBtn.style.opacity = "1";
    saveBtn.style.pointerEvents = "auto";

  });

  // Fonction pour cacher les boutons "Sélectionner" et "Sauvegarder"
  function hideActionButtons() {
    buttonsVisible = false;
    selectBtn.style.opacity = "0";
    selectBtn.style.pointerEvents = "none";
    saveBtn.style.opacity = "0";
    saveBtn.style.pointerEvents = "none";
  }

  selectBtn.addEventListener("click", () => {
    enablePostSelection();
  });

  saveBtn.addEventListener("click", () => {
    saveSelectedPosts();
  });

  post.style.position = "relative";
  post.appendChild(scraperBtn);
  post.appendChild(selectBtn);
  post.appendChild(saveBtn);
}




// Affichage des boutons après le clic sur Scraper
function showActionButtons(post, platform) {
  // Suppression des anciens boutons
  post.querySelectorAll(".action-btn").forEach(btn => btn.remove());

  // Bouton "Sélectionner"
  let selectBtn = document.createElement("button");
  selectBtn.innerText = "✔️ Sélectionner";
  selectBtn.className = "action-btn";
  selectBtn.style.cssText = `
    position: absolute;
    top: 50px;
    right: 10px;
    background-color: #3498db;
    color: white;
    border: none;
    padding: 6px 12px;
    cursor: pointer;
    border-radius: 5px;
    font-size: 14px;
    font-weight: bold;
  `;
  selectBtn.addEventListener("click", () => {
    enablePostSelection();

  });

  // Bouton "Sauvegarder"
  let saveBtn = document.createElement("button");
  saveBtn.innerText = "💾 Sauvegarder";
  saveBtn.className = "action-btn";
  saveBtn.style.cssText = `
    position: absolute;
    top: 90px;
    right: 10px;
    background-color: #3498db;
    color: black;
    border: none;
    padding: 6px 12px;
    cursor: pointer;
    border-radius: 5px;
    font-size: 14px;
    font-weight: bold;
  `;
  saveBtn.addEventListener("click", () => {

    saveSelectedPosts()
  });



  // Ajouter les boutons au post
  post.appendChild(selectBtn);
  post.appendChild(saveBtn);
}



// Exécuter la fonction
addButtonToPosts();







function createPopup(ideaData) {
  const existing = document.getElementById("ai-generator-popup");
  if (existing) existing.remove();

  const popup = document.createElement("div");
  popup.id = "ai-generator-popup";
  Object.assign(popup.style, {
    position: "fixed",
    bottom: "20px",
    right: "20px",
    width: "350px",
    background: "#fff",
    border: "1px solid #ccc",
    boxShadow: "0 4px 8px rgba(0,0,0,0.2)",
    padding: "16px",
    borderRadius: "12px",
    zIndex: "100000",
    fontFamily: "Arial, sans-serif"
  });

  popup.innerHTML = ` 
    <div style="max-width: 420px; max-height: 80vh; overflow-y: auto; background: #fff; padding: 20px; border-radius: 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.15); font-family: 'Roboto', sans-serif; position: relative; color: #111;">
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <h3 style="margin: 0; font-size: 18px; font-weight: 600;">Generated Ideas</h3>
        <button id="close-popup" style="background: transparent; border: none; font-size: 20px; color: #999; cursor: pointer;" title="Close">✖️</button>
      </div>

      <!-- Bloc idées -->
      <div style="max-height: 280px; overflow-y: auto; margin-bottom: 16px;">
        ${ideaData.map(idea => `
          <div style="margin-bottom: 14px;">
            <div style="font-size: 14px; font-weight: 500; color: #333;">
              ${idea.title} 
              <span style="font-size: 11px; color: #888;">(${idea.platform})</span>
            </div>
            <div style="margin-top: 4px; font-size: 13px; color: #555;">
              ${idea.text || idea.selected_text}
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Zone de texte -->
      <textarea id="ai-thoughts" rows="3" placeholder="Add your thoughts..." style="width: 100%; padding: 10px; font-size: 13px; border: 1px solid #ccc; border-radius: 8px; resize: vertical; box-sizing: border-box; font-family: inherit; margin-bottom: 12px;"></textarea>

      <!-- Bouton génération -->
      <button id="generate-ai" style="width: 100%; padding: 10px 14px; background: #4f46e5; color: white; font-weight: 500; border: none; border-radius: 8px; cursor: pointer; font-size: 14px; transition: background 0.2s ease;">Generate with AI</button>

      <!-- Résultat IA -->
      <div id="ai-response" style="margin-top: 16px; font-size: 13px; line-height: 1.5; color: #222;"></div>

      <!-- Bouton sauvegarde -->
      <button id="save-content" style="display: none; margin-top: 12px; width: 100%; padding: 10px 14px; background: #10b981; color: white; font-weight: 500; border: none; border-radius: 8px; cursor: pointer; font-size: 14px;">
        💾 Save Content
      </button>

      <!-- Zone d'erreur ou succès -->
      <div id="save-status" style="margin-top: 10px; font-size: 13px;"></div>
    </div>
  `;

  document.body.appendChild(popup);

  // Close
  popup.querySelector("#close-popup").addEventListener("click", () => {
    popup.remove();
  });

  // Générer contenu IA
  document.getElementById("generate-ai").addEventListener("click", async () => {
    const thoughts = document.getElementById("ai-thoughts").value;
    const selectedText = ideaData.map(idea => idea.text || idea.selected_text).join(" ");
    const finalMessage = `${thoughts} ${selectedText}`.trim();

    const payload = { message: finalMessage };
    const responseDiv = document.getElementById("ai-response");
    const saveButton = document.getElementById("save-content");
    const statusDiv = document.getElementById("save-status");

    responseDiv.innerText = "Generating...";
    statusDiv.innerText = "";
    saveButton.style.display = "none";

    try {
      const res = await fetch("http://localhost:5000/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      responseDiv.innerText = data.response;
      saveButton.style.display = "block"; // Afficher bouton "Save"
      saveButton.setAttribute("data-response", data.response); // Stocker réponse dans attribut
    } catch (err) {
      responseDiv.innerText = "Failed to generate content.";
    }
  });

  document.getElementById("save-content").addEventListener("click", async () => {
    const saveButton = document.getElementById("save-content");
    const response = saveButton?.getAttribute("data-response");
    const responseDiv = document.getElementById("ai-response");
    const statusDiv = document.getElementById("save-status");

    // Vérifie si l'élément est trouvé
    if (!statusDiv) {
      console.error("Le statusDiv est introuvable.");
      return;
    }

    // Si response ou ideaData est vide
    if (!response || typeof ideaData === "undefined" || !ideaData.length) {
      statusDiv.innerText = "⚠️ Nothing to save.";
      statusDiv.style.color = "#ef4444";
      return;
    }

    const payload = [{ generated_text: response }];
    console.log("payload", payload);

    try {
      const res = await fetch("http://localhost:5000/generated-idea/addContent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      console.log("Response:", res);

      if (res.ok) {
        statusDiv.innerText = "✅ Content saved successfully!";
        statusDiv.style.color = "#10b981";
        chrome.runtime.sendMessage({ action: "openContent" });
      } else {
        statusDiv.innerText = "❌ Failed to save content.";
        statusDiv.style.color = "#ef4444";

        console.log("Erreur lors de l'enregistrement", res.status);
        const errorMessage = res.status.toString();
        console.log("Message d'erreur :", errorMessage);

        if (res.status === 500 || res.status === 401) {
          showPopup("Session expirée, redirection vers la connexion...", "error");
          chrome.runtime.sendMessage({ action: "openSignIn" });
        } else {
          showPopup("Erreur lors de la sauvegarde : " + errorMessage, "error");
        }
      }
    } catch (err) {
      statusDiv.innerText = "⚠️ Error while saving.";
      statusDiv.style.color = "#ef4444";
      console.error("Erreur lors de l'enregistrement :", err);
      showPopup("Erreur technique. Essayez à nouveau.", "error");
    }
  });


}


