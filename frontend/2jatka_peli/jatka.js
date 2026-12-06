const form = document.getElementById("player-form");
const input = document.getElementById("player-name");
const statusMessage = document.getElementById("status");
const next = document.getElementById("next");
const submit = form.querySelector('button[type="submit"]');
let busy = false;

form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (busy) return;
    next.hidden = true;
    statusMessage.textContent = "";
    const name = input.value.trim();
    if (!name) return;
    busy = true;
    input.disabled = submit.disabled = true;
    try {
        const game = await KittySave.load(name);
        if (!game) throw new Error("Tallennusta ei löytynyt tällä nimellä.");
        KittySave.select(game.name);
        statusMessage.textContent = "Tervetuloa takaisin, " + game.name + "!";
        statusMessage.className = "message success";
        next.href = "../3game/kitty.html";
        next.hidden = false;
    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = "message error";
    } finally {
        busy = false;
        input.disabled = submit.disabled = false;
    }
});
input.addEventListener("input", function () {
    next.hidden = true;
    statusMessage.textContent = "";
});
