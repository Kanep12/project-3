const apiUrl = "https://tinkr.tech/sdb/poly/wander";
const tinkrUrl = "https://tinkr.tech";

const game = document.querySelector("#game");
const usernameInput = document.querySelector("#username");
const messageInput = document.querySelector("#message");
const joinButton = document.querySelector("#joinButton");
const talkButton = document.querySelector("#talkButton");
const statusText = document.querySelector("#status");

let playerKey = localStorage.getItem("wanderPlayerKey");
let username = localStorage.getItem("wanderUsername") || "";
let mapWidth = 800;
let mapHeight = 600;

usernameInput.value = username;

if (playerKey && username) {
    statusText.textContent = `Oled liitunud nimega ${username}.`;
}

function showStatus(text) {
    statusText.textContent = text;
}

function getImageUrl(image) {
    if (image.startsWith("http")) {
        return image;
    }

    return tinkrUrl + image;
}

function renderWorld(state) {
    game.innerHTML = "";
    mapWidth = state.map_width;
    mapHeight = state.map_height;
    game.style.width = `${mapWidth}px`;
    game.style.height = `${mapHeight}px`;

    for (const player of state.players) {
        const playerElement = document.createElement("div");
        playerElement.className = "player";
        playerElement.style.left = `${player.x}px`;
        playerElement.style.top = `${player.y}px`;

        if (player.username === username && playerKey) {
            playerElement.classList.add("own-player");
        }

        const image = document.createElement("img");
        image.src = getImageUrl(player.image);
        image.width = player.width;
        image.height = player.height;
        image.alt = player.username;

        const name = document.createElement("div");
        name.className = "player-name";
        name.textContent = player.username;

        playerElement.appendChild(image);
        playerElement.appendChild(name);

        if (player.message) {
            const speech = document.createElement("div");
            speech.className = "speech";
            speech.textContent = player.message;
            playerElement.appendChild(speech);
        }

        game.appendChild(playerElement);
    }
}

async function loadWorld() {
    try {
        const response = await fetch(apiUrl);
        const state = await response.json();
        renderWorld(state);
    } catch {
        showStatus("Mänguserveriga ei saanud ühendust.");
    }
}

async function sendAction(action) {
    const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(action)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Tekkis viga");
    }

    return result;
}

async function joinGame() {
    const newUsername = usernameInput.value.trim();

    if (!newUsername) {
        showStatus("Palun sisesta nimi.");
        return;
    }

    try {
        const result = await sendAction({
            action: "join",
            username: newUsername
        });

        username = newUsername;
        playerKey = result.player_key;
        localStorage.setItem("wanderUsername", username);
        localStorage.setItem("wanderPlayerKey", playerKey);
        showStatus(`Liitusid mänguga nimega ${username}.`);
        loadWorld();
    } catch (error) {
        showStatus(`Liitumine ebaõnnestus: ${error.message}`);
    }
}

async function movePlayer(event) {
    if (!playerKey) {
        showStatus("Enne liikumist liitu mänguga.");
        return;
    }

    const x = Math.round(event.offsetX);
    const y = Math.round(event.offsetY);

    try {
        await sendAction({
            action: "move",
            player_key: playerKey,
            x: x,
            y: y
        });

        showStatus(`Liikusid asukohta ${x}, ${y}.`);
    } catch (error) {
        showStatus(`Liikumine ebaõnnestus: ${error.message}`);
    }
}

async function talk() {
    const message = messageInput.value.trim();

    if (!playerKey) {
        showStatus("Enne rääkimist liitu mänguga.");
        return;
    }

    if (!message) {
        showStatus("Kirjuta enne sõnum.");
        return;
    }

    try {
        await sendAction({
            action: "talk",
            player_key: playerKey,
            message: message
        });

        messageInput.value = "";
        showStatus("Sõnum saadetud.");
    } catch (error) {
        showStatus(`Sõnumi saatmine ebaõnnestus: ${error.message}`);
    }
}

joinButton.addEventListener("click", joinGame);
talkButton.addEventListener("click", talk);
game.addEventListener("click", movePlayer);

usernameInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        joinGame();
    }
});

messageInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        talk();
    }
});

loadWorld();
setInterval(loadWorld, 1000);
