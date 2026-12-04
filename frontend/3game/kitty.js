// Pelaajan tiedot

let catCoins = 100;
let isTraveling = false;

const destination = document.getElementById("destination");


// =======================
//    PELAAJAN TALLENNUS
// =======================

function refreshBalance() {

    try {

        const game = KittySave.current();

        if (!game) {
            window.location.replace("../1index/index.html");
            return null;
        }

        catCoins = game.coins;

        document.getElementById("balance").textContent =
            "CatCoinit: " + catCoins;

        document.getElementById("playerInfo").textContent =
            "Pelaaja: " + game.name;

        return game;

    } catch (error) {

        destination.textContent =
            "Tallennusta ei voitu lukea.";

        return null;

    }
}


// Haetaan pelaajan tiedot sivun avautuessa

const initialGame = refreshBalance();

if (initialGame && initialGame.trips.length > 0) {

    const lastTrip =
        initialGame.trips[initialGame.trips.length - 1];

    destination.textContent =
        "Viimeisin matkakohde: " + lastTrip.country;

}


// =======================
//      CATCOIN-NAPPI
// =======================

function showBalance() {

    if (isTraveling || !refreshBalance()) return;

    const balance = document.getElementById("balance");
    const coinButton = document.getElementById("coinButton");

    balance.hidden = !balance.hidden;

    coinButton.setAttribute(
        "aria-expanded",
        String(!balance.hidden)
    );

}


// =======================
//       YLÄVALIKKO
// =======================

const menuDialog = document.getElementById("menuDialog");
const menuFrame = document.getElementById("menuFrame");


// Avataan Catcoin- tai Matkat-ikkuna

function openMenu(page) {

    if (isTraveling || !refreshBalance() || menuDialog.open) {
        return;
    }

    menuFrame.src = "menu/menu.html#" + page;

    menuDialog.showModal();

}


// Suljetaan ikkuna

function closeMenu() {

    if (menuDialog.open) {

        menuDialog.close();

    }

}


// Päivitetään rahat ikkunan sulkeutuessa

menuDialog.addEventListener("close", function () {

    menuFrame.src = "about:blank";

    refreshBalance();

});


// Vastaanotetaan viestejä menu.js-tiedostosta

window.addEventListener("message", function (event) {

    if (event.origin !== window.location.origin ||
        event.source !== menuFrame.contentWindow) {

        return;

    }

    if (event.data === "closeGameMenu") {

        closeMenu();

    }

    if (event.data === "coinsUpdated") {

        refreshBalance();

    }

});


// =======================
//       MATKAKOHTEET
// =======================

const countries = {
    Egypti: "Kairo",
    Japani: "Tokio",
    Ranska: "Pariisi"
};


// =======================
//      MAAN VALINTA
// =======================

async function chooseCountry(country, button) {

    if (
        isTraveling ||
        !Object.hasOwn(countries, country) ||
        !refreshBalance()
    ) {
        return;
    }

    isTraveling = true;

    document.body.classList.add("traveling");

    // Estetään nappien käyttö animaation aikana

    const controls = document.querySelectorAll(
        ".answer, .game-nav button, #coinButton"
    );

    controls.forEach(btn => {

        btn.disabled = true;

    });


    // Poistetaan aikaisempi valinta

    document.querySelectorAll(".answer").forEach(btn => {

        btn.classList.remove("selected");

        btn.setAttribute("aria-pressed", "false");

    });


    // Merkitään valittu maa

    button.classList.add("selected");

    button.setAttribute("aria-pressed", "true");

    destination.textContent =
        "Matkustetaan: " + country;


    // Piilotetaan rahamäärä

    document.getElementById("balance").hidden = true;

    document.getElementById("coinButton")
        .setAttribute("aria-expanded", "false");


    try {

        // Käynnistetään lentomatkan animaatio

        await startCloudAnimation();


        // Tallennetaan suoritettu matka

        KittySave.update(function (game) {

            game.trips.push({

                destination: countries[country],

                country: country,

                date: new Date().toLocaleDateString("fi-FI"),

                status: "Matkustettu"

            });

        });


        destination.textContent =
            "Valittu matkakohde: " + country;

    } catch (error) {

        destination.textContent =
            "Matkaa ei voitu suorittaa tai tallentaa.";

    } finally {

        // Palautetaan pelin normaali tila

        const clouds =
            document.getElementById("cloudTransition");

        const flyer =
            document.getElementById("cloudFlyer");

        clouds.style.visibility = "hidden";

        clouds.style.pointerEvents = "none";

        clouds.style.transform = "translateY(140%)";

        flyer.style.visibility = "hidden";

        document.body.classList.remove("traveling");

        controls.forEach(btn => {

            btn.disabled = false;

        });

        isTraveling = false;

    }

}


// =======================
//      PILVIANIMAATIO
// =======================

async function startCloudAnimation() {

    const clouds =
        document.getElementById("cloudTransition");

    const flyer =
        document.getElementById("cloudFlyer");


    // Kopioidaan alkuperäinen Kitty

    const originalKitty =
        document.querySelector(".plane-svg");

    const flyingKitty =
        originalKitty.cloneNode(true);


    // Estetään SVG-tunnisteiden päällekkäisyys

    flyingKitty.innerHTML = flyingKitty.innerHTML.replace(

        /(id="|url\(#)(metal|wing|eye)/g,

        "$1flight-$2"

    );

    flyer.replaceChildren(flyingKitty);


    // Poistetaan vanhat animaatioluokat

    clouds.classList.remove("active", "exit");

    flyer.classList.remove("fly");

    clouds.style.animation = "none";

    flyer.style.animation = "none";

    clouds.style.visibility = "visible";

    clouds.style.pointerEvents = "auto";

    flyer.style.visibility = "hidden";


    // 1. Pilvet nousevat alhaalta

    await moveElement(

        clouds,

        "translateY(140%)",

        "translateY(0%)",

        1800,

        "ease-in-out"

    );


    // 2. Kitty lentää vaakasuoraan

    flyer.style.visibility = "visible";

    await moveElement(

        flyer,

        "translate(-100%, -50%)",

        "translate(100vw, -50%)",

        2800,

        "linear"

    );

    flyer.style.visibility = "hidden";


    // 3. Pilvet jatkavat ylöspäin

    await moveElement(

        clouds,

        "translateY(0%)",

        "translateY(-160%)",

        2200,

        "ease-in-out"

    );

}


// =======================
//    ANIMAATION APUFUNKTIO
// =======================

async function moveElement(
    element,
    from,
    to,
    duration,
    easing
) {

    // Huomioidaan vähennetyn liikkeen asetus

    if (
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {

        duration = 1;

    }

    element.style.transform = from;

    const animation = element.animate(

        [
            { transform: from },
            { transform: to }
        ],

        {
            duration: duration,
            easing: easing,
            fill: "forwards"
        }

    );

    await animation.finished;

    element.style.transform = to;

    animation.cancel();

}