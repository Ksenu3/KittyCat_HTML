// Kolme vaihtuvaa matkakohdetta SQL:stä. Tavoitteena Thaimaa.
let isTraveling = false;
let isRestarting = false;
let loading = false;
let refreshRequest = 0;
let player = null;
let options = [];
const destination = document.getElementById("destination");
const travelMessage = document.getElementById("travelMessage");
const menuDialog = document.getElementById("menuDialog");
const menuFrame = document.getElementById("menuFrame");
const winDialog = document.getElementById("winDialog");
const restartButton = document.getElementById("restartButton");
const homeButton = document.getElementById("homeButton");
const restartMessage = document.getElementById("restartMessage");
const answers = [...document.querySelectorAll(".answer")];
const names = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["fi"], {type: "region"}) : null;
function countryName(code, fallback) {
    if (names && /^[A-Z]{2}$/.test(code || "")) {
        try { return names.of(code) || fallback; } catch (_) { /* SQL-nimi */ }
    }
    return fallback || code || "Tuntematon";
}
function message(text = "") {
    travelMessage.textContent = text;
    travelMessage.hidden = !text;
}
function showPlayer(game) {
    player = game;
    document.getElementById("balance").textContent = "CatCoinit: " + game.coins;
    document.getElementById("playerInfo").textContent = "Pelaaja: " + game.name;
    destination.textContent = "Nykyinen maa: " + countryName(game.country_code, game.country);
}
function renderOptions() {
    answers.forEach((button, index) => {
        const item = options[index];
        button.hidden = !item && !!player && !loading;
        button.disabled = loading || isTraveling || isRestarting || !player || player.won || !item;
        button.classList.remove("selected");
        button.setAttribute("aria-pressed", "false");
        const name = button.querySelector(".country-name");
        const price = button.querySelector(".ticket-price");
        name.textContent = item ? countryName(item.code, item.name) : loading ? "Ladataan…" : "–";
        price.textContent = item ? item.price + " ¢" : "";
        button.title = item ? item.airport + " • " + item.distance.toLocaleString("fi-FI") + " km" : "";
    });
}
function showWin() {
    if (!player?.won || isTraveling || isRestarting || winDialog.open || menuDialog.open) return;
    restartMessage.hidden = true;
    restartMessage.textContent = "";
    winDialog.showModal();
}
async function loadDestinations() {
    const requestId = ++refreshRequest;
    loading = true;
    renderOptions();
    try {
        const result = await KittySave.destinations();
        if (requestId !== refreshRequest) return null;
        options = result.destinations.slice(0, 3);
        showPlayer(result.player);
        return result.player;
    } catch (error) {
        if (requestId !== refreshRequest) return null;
        options = [];
        message(error.message);
        console.error(error);
        return null;
    } finally {
        if (requestId === refreshRequest) {
            loading = false;
            renderOptions();
            showWin();
        }
    }
}
async function showBalance() {
    if (isTraveling || isRestarting || loading) return;
    const game = await loadDestinations();
    if (!game || isTraveling || game.won) return;
    const balance = document.getElementById("balance");
    balance.hidden = !balance.hidden;
    document.getElementById("coinButton").setAttribute("aria-expanded", String(!balance.hidden));
}
async function openMenu(page) {
    if (isTraveling || isRestarting || loading || menuDialog.open || winDialog.open) return;
    const game = await loadDestinations();
    if (!game || game.won || isTraveling || menuDialog.open || winDialog.open) return;
    menuFrame.src = "menu/menu.html#" + page;
    menuDialog.showModal();
}
function closeMenu() { if (menuDialog.open) menuDialog.close(); }
menuDialog.addEventListener("close", () => { menuFrame.src = "about:blank"; loadDestinations(); });
window.addEventListener("message", event => {
    if (event.origin !== window.location.origin || event.source !== menuFrame.contentWindow) return;
    if (event.data === "closeGameMenu") closeMenu();
    if (event.data === "coinsUpdated" && !isTraveling && !isRestarting) loadDestinations();
});
answers.forEach((button, index) => button.addEventListener("click", () => chooseCountry(index, button)));
async function chooseCountry(index, button) {
    const item = options[index];
    if (loading || isTraveling || isRestarting || !item || !player || player.won) return;
    if (player.coins < item.price) {
        message("Tarvitset vielä " + (item.price - player.coins) + " Catcoinia. Vastaa Catcoin-kysymyksiin!");
        return;
    }
    const label = countryName(item.code, item.name);
    const origin = player.country_code;
    isTraveling = true;
    ++refreshRequest;
    const controls = document.querySelectorAll(".game-nav button, #coinButton");
    controls.forEach(btn => btn.disabled = true);
    renderOptions();
    button.classList.add("selected");
    button.setAttribute("aria-pressed", "true");
    let updated = null;
    let failure = null;
    try {
        message("Ostetaan lento…");
        // Hinta ja saldo tarkistetaan palvelimella ennen pilvianimaatiota.
        updated = await KittySave.travel(item.code, origin, item.price, label);
        document.body.classList.add("traveling");
        document.getElementById("balance").hidden = true;
        document.getElementById("coinButton").setAttribute("aria-expanded", "false");
        message("Matkustetaan: " + label);
        try { await startCloudAnimation(); } catch (error) { console.error("Animaatiovirhe:", error); }
        showPlayer(updated);
        options = [];
    } catch (error) {
        console.error("Matkustusvirhe:", error);
        failure = "Matka ei onnistunut: " + error.message;
    } finally {
        resetCloudAnimation();
        document.body.classList.remove("traveling");
        isTraveling = false;
        // Vaihtoehdot päivittyvät vasta onnistuneen lennon ja animaation jälkeen.
        const refreshed = await loadDestinations();
        controls.forEach(btn => btn.disabled = false);
        if (failure) message(failure);
        else if (updated && refreshed) message(updated.historySaved ? "" : "Matkahistoriaa ei voitu tallentaa selaimeen.");
        showWin();
    }
}
// Voittoikkuna: aloitetaan sama peli uudelleen, ei uutta pelaajariviä.
winDialog.addEventListener("cancel", event => event.preventDefault());
homeButton.addEventListener("click", () => { if (!isRestarting) window.location.href = "../1index/index.html"; });
restartButton.addEventListener("click", async () => {
    if (isRestarting || !player?.won) return;
    isRestarting = true;
    restartButton.disabled = homeButton.disabled = true;
    restartMessage.hidden = false;
    restartMessage.textContent = "Aloitetaan uusi seikkailu…";
    try {
        const restarted = await KittySave.restart();
        options = [];
        showPlayer(restarted);
        winDialog.close();
        message(restarted.historySaved ? "" : "Vanhaa selaimen matkahistoriaa ei voitu tyhjentää.");
        await loadDestinations();
    } catch (error) {
        restartMessage.textContent = error.message;
    } finally {
        isRestarting = false;
        restartButton.disabled = homeButton.disabled = false;
        renderOptions();
    }
});

async function startCloudAnimation() {
    const clouds = document.getElementById("cloudTransition");
    const flyer = document.getElementById("cloudFlyer");
    const originalKitty = document.querySelector(".plane-wrap .plane-svg");
    if (!clouds || !flyer || !originalKitty) throw new Error("Animaation HTML-elementtejä ei löydy.");
    const flyingKitty = originalKitty.cloneNode(true);
    flyingKitty.innerHTML = flyingKitty.innerHTML.replace(/(id="|url\(#)(metal|wing|eye)/g, "$1flight-$2");
    flyer.replaceChildren(flyingKitty);
    resetCloudAnimation();
    clouds.style.visibility = "visible";
    clouds.style.pointerEvents = "auto";
    try {
        await moveElement(clouds, "translateY(140%)", "translateY(0%)", 1800, "ease-in-out");
        flyer.style.visibility = "visible";
        await moveElement(flyer, "translate(-100%, -50%)", "translate(100vw, -50%)", 2800, "linear");
        flyer.style.visibility = "hidden";
        await moveElement(clouds, "translateY(0%)", "translateY(-160%)", 2200, "ease-in-out");
    } finally { resetCloudAnimation(); }
}

async function moveElement(element, from, to, duration, easing) {
    element.style.transition = "none";
    element.style.animation = "none";
    element.style.transform = from;
    element.getBoundingClientRect();
    element.style.transition = `transform ${duration}ms ${easing}`;
    element.style.transform = to;
    await new Promise(resolve => setTimeout(resolve, duration + 50));
    element.style.transition = "none";
    element.style.transform = to;
}

function resetCloudAnimation() {
    const clouds = document.getElementById("cloudTransition");
    const flyer = document.getElementById("cloudFlyer");
    if (clouds) {
        clouds.classList.remove("active", "exit");
        clouds.style.transition = "none";
        clouds.style.animation = "none";
        clouds.style.visibility = "hidden";
        clouds.style.pointerEvents = "none";
        clouds.style.transform = "translateY(140%)";
    }
    if (flyer) {
        flyer.classList.remove("fly");
        flyer.style.transition = "none";
        flyer.style.animation = "none";
        flyer.style.visibility = "hidden";
        flyer.style.transform = "translate(-100%, -50%)";
    }
}

loadDestinations();
