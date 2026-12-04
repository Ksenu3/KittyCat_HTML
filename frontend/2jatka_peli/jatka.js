const form = document.getElementById("player-form");
const input = document.getElementById("player-name");
const status = document.getElementById("status");
const next = document.getElementById("next");


// Tallennetun pelin etsiminen

form.addEventListener("submit", function (event) {

    event.preventDefault();

    next.hidden = true;

    const name = input.value.trim();

    if (!name) return;

    try {

        // Haetaan pelaajan tallennus
        const game = KittySave.load(name);

        // Jos tallennusta ei löydy
        if (!game) {

            status.textContent =
                "Tallennusta ei löytynyt tällä nimellä.";

            status.className = "message error";

            return;
        }

        // Valitaan aktiivinen pelaaja
        KittySave.select(game.name);

        // Tervetuloviesti
        status.textContent =
            "Tervetuloa takaisin, " + game.name + "!";

        status.className = "message success";

        // Linkki varsinaiseen peliin
        next.href =
            "../3game/kitty.html?mode=continue&name=" +
            encodeURIComponent(game.name);

        next.hidden = false;

    } catch (error) {

        status.textContent =
            "Tallennusta ei voitu lukea.";

        status.className = "message error";

        next.hidden = true;

    }

});


// Tyhjennetään ilmoitus, kun nimeä muutetaan

input.addEventListener("input", function () {

    next.hidden = true;

    status.textContent = "";

});