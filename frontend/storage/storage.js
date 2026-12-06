// SQL on pelaajan nimen, sijainnin ja Catcoin-saldon lähde.
// Aikaisemmat matkat säilytetään tällä selaimella ilman uutta SQL-taulua.
const KittySave = {
    async api(path, method = "GET", data = null) {
        if (window.location.protocol === "file:") {
            throw new Error("Avaa peli Kaynnista peli.bat -tiedostolla. Pelin osoite on http://127.0.0.1:5000/.");
        }
        const options = { method, cache: "no-store" };
        if (data !== null) {
            options.headers = { "Content-Type": "application/json" };
            options.body = JSON.stringify(data);
        }
        let response;
        try {
            response = await fetch(path, options);
        } catch (error) {
            throw new Error("Pelipalvelin ei vastaa. Avaa projekti Kaynnista peli.bat -tiedostolla.");
        }
        let result;
        try { result = await response.json(); }
        catch (error) {
            throw new Error("Avaa peli Kaynnista peli.bat -tiedostolla, ei suoraan HTML-tiedostosta.");
        }
        if (!response.ok) {
            const error = new Error(result.error || "Palvelinvirhe.");
            error.status = response.status;
            throw error;
        }
        return result;
    },
    historyKey(player) {
        return "kitty-cat-trips:v2:" + player.id + ":" + player.name;
    },
    readHistory(player) {
        try {
            const result = JSON.parse(localStorage.getItem(this.historyKey(player)) || "[]");
            return Array.isArray(result) ? result.filter(t => t && typeof t.country === "string") : [];
        } catch (error) { return []; }
    },
    withHistory(player) {
        if (!player) return null;
        return { ...player, trips: this.readHistory(player) };
    },
    async create(name) {
        const player = await this.api("/api/players", "POST", { name });
        this.select(player.name);
        try { localStorage.removeItem(this.historyKey(player)); } catch (error) { /* SQL-tallennus onnistui. */ }
        return this.withHistory(player);
    },
    async list() { return await this.api("/api/players"); },
    async load(name) {
        if (!name) return null;
        try {
            return this.withHistory(await this.api("/api/player?name=" + encodeURIComponent(name)));
        } catch (error) {
            if (error.status === 404) return null;
            throw error;
        }
    },
    select(name) { sessionStorage.setItem("kitty-cat-current-player", name); },
    currentName() { return sessionStorage.getItem("kitty-cat-current-player"); },
    async current() { return await this.load(this.currentName()); },
    async answerQuestion(difficulty, question, answer) {
        const name = this.currentName();
        if (!name) throw new Error("Aktiivista pelaajaa ei löytynyt.");
        return await this.api("/api/coins", "POST", { name, difficulty, question, answer });
    },
    async destinations() {
        const name = this.currentName();
        if (!name) throw new Error("Aktiivista pelaajaa ei löytynyt.");
        return await this.api("/api/destinations?name=" + encodeURIComponent(name));
    },
    async restart() {
        const name = this.currentName();
        if (!name) throw new Error("Aktiivista pelaajaa ei löytynyt.");
        const player = await this.api("/api/restart", "POST", { name });
        let historySaved = true;
        try { localStorage.removeItem(this.historyKey(player)); }
        catch (error) { historySaved = false; }
        return { ...player, trips: [], historySaved };
    },
    async travel(country, origin, price, displayName) {
        const name = this.currentName();
        if (!name) throw new Error("Aktiivista pelaajaa ei löytynyt.");
        const player = await this.api("/api/travel", "POST", { name, country, origin, price });
        const trips = this.readHistory(player);
        trips.push({ country: displayName || player.country, code: player.country_code, destination: player.airport || player.country,
                     date: new Date().toLocaleDateString("fi-FI"), status: "Matkustettu – " + player.cost + " ¢" });
        let historySaved = true;
        try { localStorage.setItem(this.historyKey(player), JSON.stringify(trips)); }
        catch (error) { historySaved = false; }
        return { ...player, trips, historySaved };
    }
};
