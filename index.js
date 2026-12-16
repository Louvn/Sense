// -- HTML Elements --

// in-game
const feedbackLayer = document.getElementById("feedbackLayer");
const sentencePartsDiv = document.getElementById("sentenceParts");
const attemptTemplate = document.getElementById("attemptTemplate");
const gameCard = document.getElementById("gameCard");
const menuButton = document.getElementById("menuButton");

// info
const infoCard = document.getElementById("infoCard");
const infoName = document.getElementById("infoName");
const infoCreator = document.getElementById("infoCreator");
const infoAttempt = document.getElementById("infoAttempt");
const infoSentence = document.getElementById("infoSentence");

// menu
const menuCard = document.getElementById("menuCard");

// states changing while playing
let currentOriginalSentence = null;
let previousInput = null;


// -- Saving --

async function loadGame() {
    let savedGame;

    if ("everlyAPI" in window) {
        savedGame = await everlyAPI.loadGame();
    } else {
        savedGame = JSON.parse(localStorage.getItem("save"));
    }

    return savedGame;
}

function saveGame(game) {
    if ("everlyAPI" in window) {
        everlyAPI.saveGame(game);
    } else {
        localStorage.setItem("save", JSON.stringify(game));
    }
}

// -- In-Game --

function cleanText(txt) {
    // function to clean text before comparing
    const cleanText = txt.trim().replace(/[.,!?;:()"'“”]/g, '');
    return cleanText
}

function getFewSentenceSnippets(sentence, amount, maxSnippetLength) {
    let snippets = [];
    const splittedSentence = sentence.split(" ");

    // less and shorter snippets for short sentences
    let requiredSnippets;
    let requiredMaxSnippetLength;

    if (splittedSentence.length > amount) {
        requiredSnippets = amount;
        requiredMaxSnippetLength = maxSnippetLength;
    } else {
        requiredSnippets = Math.floor(splittedSentence.length / 2)
        if (requiredSnippets < 2) requiredSnippets = 2;
        requiredMaxSnippetLength = 2;
    }

    // get snippets
    let loopCounter = 0;

    for (let i = 0; i < requiredSnippets; i++) {

        // skip if retryed often
        if (loopCounter > 10) {
            loopCounter = 0;
            continue;
        }

        const randomIndex = Math.floor(Math.random() * splittedSentence.length);

        const snippet = splittedSentence.slice(randomIndex, randomIndex + Math.floor(Math.random() * requiredMaxSnippetLength) + 1).join(" "); // + 1 to make sure it's not 0
        
        if (snippets.filter(s => s.includes(snippet)).length !== 0) {
            i -= 1; // to retry
            loopCounter += 1;
            continue;
        };
        snippets.push(snippet);
    }
    return snippets;
}

function showSentenceSnippets(snippets) {
    sentencePartsDiv.innerHTML = "";

    snippets.forEach(part => {
        const el = document.createElement("span");
        el.textContent = part;
        sentencePartsDiv.appendChild(el);
    });
}

function showFeedback(originalSentence, inputSentence, inputField, sendButton, atWin) {

    // -- marking --
    let htmlElements = [];
    const splittedInputSentence = inputSentence.toLowerCase().split(" ");
    const splittedOriginalSentence = originalSentence.toLowerCase().split(" ");

    // tracking variables
    let red = 0;
    let yellow = 0;
    let green = 0;

    for (let i = 0; i < splittedInputSentence.length; i++) {
        const rgx = new RegExp(`(?<!\\w)(${splittedInputSentence[i].trim()})(?!\\w)`, "gi") // global, case insensitive & lookarounds

        // at right position => green
        if (splittedOriginalSentence[i] && cleanText(splittedInputSentence[i]) === cleanText(splittedOriginalSentence[i])) {
            htmlElements.push(splittedInputSentence[i].replace(rgx, "<mark class='green'>$1</mark>"));
            green += 1;
            continue;
        }

        // in original but other position => yellow
        if (splittedOriginalSentence.map(e => cleanText(e)).includes(cleanText(splittedInputSentence[i]))) {
            htmlElements.push(splittedInputSentence[i].replace(rgx, "<mark class='yellow'>$1</mark>"));
            yellow += 1;
            continue;
        }

        // not in original => red
        htmlElements.push(splittedInputSentence[i].replace(rgx, "<mark class='red'>$1</mark>"));
        red += 1;
    }

    // winning
    if (green === splittedOriginalSentence.length) { // full green
        atWin();
        feedbackLayer.classList.add("playAnimationTrue");
        return true;
    }

    // show markings and lock input
    const html = htmlElements.join(" ");
    inputField.innerHTML = html;
    inputField.contentEditable = false;
    sendButton.disabled = true;

    return false;
}

function newAttempt(totalAttempts, counter, atEndOfAttempts) {
    const el = attemptTemplate.content.cloneNode(true);
    const sendButton = el.querySelector(".sendButton");
    const inputField = el.querySelector(".inputField");

    counter += 1;

    sendButton.addEventListener("click", () => {
        previousInput = inputField.textContent;

        won = showFeedback(
            currentOriginalSentence,
            inputField.textContent,
            inputField,
            sendButton,
            atEndOfAttempts
        );
        if (won) return;

        if (totalAttempts > counter) return newAttempt(totalAttempts, counter, atEndOfAttempts); // recursive attempts

        // loose animation
        feedbackLayer.classList.add("playAnimationFalse");

        atEndOfAttempts();
    });


    inputField.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            e.preventDefault();
            sendButton.click();
        }

        if (e.key === "ArrowUp") {
            e.preventDefault();
            inputField.textContent = previousInput;
            
            const range = document.createRange() // TODO: finish this
        }
    });

    gameCard.appendChild(el);
    infoAttempt.textContent = `Attempt ${counter}/${totalAttempts}`;
    inputField.focus();
}

function goToMenu() {
    gameCard.style.display = "none";
    menuButton.style.display = "none";
    infoCard.style.display = "none";

    menuCard.style.display = "flex";
}

function returnToGame() {
    gameCard.style.display = "flex";
    menuButton.style.display = "inline";
    infoCard.style.display = "inline";

    menuCard.style.display = "none";
}

function newSentenceIterative(sentences, totalSentences, counter, totalAttempts, totalSnippets, maxSnippetLength) {

    function newSentence() {
        if (sentences.length < 1) return goToMenu();

        const randomIndex = Math.floor(Math.random() * sentences.length);
        const sentence = sentences[randomIndex];

        // avoid having the same sentence twice
        sentences = sentences.filter(e => e !== sentences[randomIndex]);

        currentOriginalSentence = sentence;
        parts = getFewSentenceSnippets(sentence, totalSnippets, maxSnippetLength);
        
        showSentenceSnippets(parts);

        counter += 1;
        infoSentence.textContent = `Sentence ${counter}/${totalSentences}`;

        // delete attempts
        gameCard.querySelectorAll(".sendButton").forEach(e => e.remove());
        gameCard.querySelectorAll(".inputField").forEach(e => e.remove());

        // recursive
        newAttempt(totalAttempts, 0, newSentence); // giving func to execute after end of attempt
    }

    newSentence()
}

function startGame(gameData) {
    returnToGame();

    //showing info
    infoName.textContent = gameData.name || "[name unknown]";
    infoCreator.textContent = `Level by ${gameData.creator || "[unknown]"}`;

    // attempts and snippets
    if (!gameData.totalAttempts || !gameData.totalSnippets || !gameData.maxSnippetLength || !gameData.sentences) {
        throw new TypeError("gameData is missing required parameters");
    }

    newSentenceIterative(
        gameData.sentences,
        gameData.sentences.length,
        0,
        gameData.totalAttempts,
        gameData.totalSnippets,
        gameData.maxSnippetLength
    );
}

async function listLevelsOnMenu() {

    const list = document.getElementById("levelList");
    const template = document.getElementById("levelTemplate");

    const file = await fetch("./levels/_main.json");
    const levels = await file.json();

    for (const lvl of levels) {

        const el = template.content.cloneNode(true);
        const lvlFile = await fetch(`./levels/${lvl}.json`);
        const lvlData = await lvlFile.json();

        el.querySelector("button h2").textContent = lvlData.name;
        el.querySelector("button span").textContent = `by ${lvlData.creator} | ${lvlData.sentences.length} sentences`;
        el.querySelector("button").addEventListener("click", () => startGame(lvlData));

        list.appendChild(el);
    }
}

// -- On Start --

// reset for feedbackLayer (remove after finished animation)
feedbackLayer.addEventListener("animationend", () => {
    feedbackLayer.classList.remove("playAnimationTrue");
    feedbackLayer.classList.remove("playAnimationFalse");
});

// register onclicks
document.getElementById("menuButton").addEventListener("click", goToMenu);
document.getElementById("returnButton").addEventListener("click", returnToGame);

// hide specific elements
menuCard.style.display = "none";

// Start Game
listLevelsOnMenu();

fetch("./levels/level1.json")
    .then(response => response.json())
    .then(data => {
        startGame(data);
    });