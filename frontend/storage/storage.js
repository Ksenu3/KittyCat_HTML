// =======================
//  YHTEINEN TALLENNUS
// =======================

const KittySave = {

    // Tallennuksen tunniste

    key(name) {

        return "kitty-cat-save:" +
            name.trim().toLocaleLowerCase();

    },


    // =======================
    //    TALLENNA PELI
    // =======================

    save(game) {

        localStorage.setItem(

            this.key(game.name),

            JSON.stringify(game)

        );

        return game;

    },


    // =======================
    //    LATAA TALLENNUS
    // =======================

    load(name) {

        if (!name) return null;

        const saved =
            localStorage.getItem(this.key(name));

        if (!saved) return null;

        const game = JSON.parse(saved);

        if (!game || typeof game !== "object") {

            throw new Error("Virheellinen tallennus");

        }


        // Yhteensopivuus vanhojen tallennusten kanssa

        if (!game.name) {

            game.name = name;

        }

        if (!Number.isFinite(game.level)) {

            game.level = 1;

        }

        if (!Number.isFinite(game.coins)) {

            game.coins = 100;

        }

        if (!Array.isArray(game.trips)) {

            game.trips = [];

        }

        return game;

    },


    // =======================
    //   VALITSE PELAAJA
    // =======================

    select(name) {

        sessionStorage.setItem(

            "kitty-cat-current-player",

            name

        );

    },


    // =======================
    //   AKTIIVINEN PELAAJA
    // =======================

    current() {

        const name = sessionStorage.getItem(

            "kitty-cat-current-player"

        );

        if (!name) return null;

        return this.load(name);

    },


    // =======================
    //   PÄIVITÄ TALLENNUS
    // =======================

    update(callback) {

        const game = this.current();

        if (!game) {

            throw new Error(
                "Aktiivista pelaajaa ei löytynyt."
            );

        }

        // Muutetaan pelaajan tietoja

        callback(game);

        // Tallennetaan päivitetyt tiedot

        return this.save(game);

    }

};