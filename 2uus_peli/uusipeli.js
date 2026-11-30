const form = document.getElementById("player-form");
const input = document.getElementById("player-name");
const status = document.getElementById("status");
const next = document.getElementById("next");


// Uuden pelin luominen

form.addEventListener("submit", function (event) {

    event.preventDefault();

    next.hidden = true;
    status.textContent = "";

    const name = input.value.trim();

    if (!name) return;

    try {

        // Tarkistetaan, onko nimellä jo tallennus

        if (localStorage.getItem(KittySave.key(name)) &&
            !confirm("Tällä nimellä on jo tallennus. Aloitetaanko alusta?")) {

            return;

        }

        // Luodaan uuden pelaajan tiedot

        const game = {
            name: name,
            level: 1,
            coins: 100,
            trips: []
        };

        // Tallennetaan uusi peli

        KittySave.save(game);

        // Valitaan aktiivinen pelaaja

        KittySave.select(name);

        // Näytetään onnistumisviesti

        status.textContent =
            "Hei " + name + "! Uusi peli on luotu!";

        status.className = "message success";

        // Linkki varsinaiseen peliin

        next.href =
            "../3game/kitty.html?mode=new&name=" +
            encodeURIComponent(name);

        next.hidden = false;

    } catch (error) {

        status.textContent =
            "Tallennus ei onnistunut tässä selaimessa.";

        status.className = "message error";

        next.hidden = true;

    }

});


// Tyhjennetään ilmoitus, kun nimeä muutetaan

input.addEventListener("input", function () {

    next.hidden = true;

    status.textContent = "";

});