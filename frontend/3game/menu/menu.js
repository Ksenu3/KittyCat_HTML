const homeView = document.getElementById("homeView");
const gameView = document.getElementById("gameView");
const tripsView = document.getElementById("tripsView");

const button1 = document.getElementById("button1");
const button2 = document.getElementById("button2");
const button3 = document.getElementById("button3");

const buttonEasy = document.getElementById("buttonEasy");
const buttonHard = document.getElementById("buttonHard");

const questionPanel = document.getElementById("questionPanel");

const categoryTitle = document.getElementById("categoryTitle");
const difficultyTitle = document.getElementById("difficultyTitle");
const questionNumber = document.getElementById("questionNumber");
const questionText = document.getElementById("questionText");

const answerInput = document.getElementById("answerInput");
const checkButton = document.getElementById("checkButton");
const nextButton = document.getElementById("nextButton");
const feedback = document.getElementById("feedback");

const tripList = document.getElementById("tripList");
const coinAmount = document.getElementById("coinAmount");

let selectedCategory = "catcoin";
let selectedDifficulty = "";
let currentQuestion = 0;
let questionOrder = [];
let score = 0;
let answered = false;
let checking = false;
let balanceRequest = 0;
let tripsRequest = 0;


// =======================
//    TIETOVISAKYSYMYKSET
// =======================

const questions = {

    catcoin: {

        helppo: [
            { question: "Mikä on Suomen pääkaupunki?", answer: ["helsinki"] },
            { question: "Kuinka monta päivää viikossa on?", answer: ["7", "seitsemän"] },
            { question: "Mikä eläin sanoo miau?", answer: ["kissa"] },
            { question: "Mikä on 5 + 5?", answer: ["10", "kymmenen"] },
            { question: "Mikä on Suomen kansalliseläin?", answer: ["karhu"] },
            { question: "Minkä värinen banaani yleensä on?", answer: ["keltainen"] },
            { question: "Mikä planeetta on kotiplaneettamme?", answer: ["maa"] },
            { question: "Kuinka monta jalkaa hämähäkillä on?", answer: ["8", "kahdeksan"] },
            { question: "Mikä on maailman suurin maa pinta-alaltaan?", answer: ["venäjä"] },
            { question: "Mikä on joulukuun viimeinen päivä?", answer: ["31.12.", "31.12", "31 joulukuuta"] },
            { question: "Mikä on veden kemiallinen kaava?", answer: ["h2o"] },
            { question: "Mikä eläin on tunnettu pitkästä kaulastaan?", answer: ["kirahvi"] },
            { question: "Kuinka monta vuodenaikaa Suomessa on?", answer: ["4", "neljä"] },
            { question: "Mikä on Suomen valuutta?", answer: ["euro", "euroa"] },
            { question: "Millä aistilla kuuntelemme musiikkia?", answer: ["kuulo", "korvilla"] },
            { question: "Mikä on punaisen ja sinisen sekoitusväri?", answer: ["violetti", "liila"] },
            { question: "Mikä lintu ei osaa lentää ja elää Etelämantereella?", answer: ["pingviini"] },
            { question: "Mikä on 12 - 5?", answer: ["7", "seitsemän"] },
            { question: "Mikä hedelmä tunnetaan oranssista väristään?", answer: ["appelsiini"] },
            { question: "Kuinka monta kuukautta vuodessa on?", answer: ["12", "kaksitoista"] }
        ],

        vaikea: [
            { question: "Mikä on Australian pääkaupunki?", answer: ["canberra"] },
            { question: "Mikä on maailman suurin valtameri?", answer: ["tyyni valtameri", "tyyni"] },
            { question: "Missä maassa sijaitsee Machu Picchu?", answer: ["peru"] },
            { question: "Mikä on Japanin valuutta?", answer: ["jeni", "jen"] },
            { question: "Mikä on maailman korkein vuori?", answer: ["mount everest", "everest"] },
            { question: "Mikä on Kanadan pääkaupunki?", answer: ["ottawa"] },
            { question: "Missä maassa pyramideja sijaitsee Gizassa?", answer: ["egypti"] },
            { question: "Mikä planeetta tunnetaan punaisena planeettana?", answer: ["mars"] },
            { question: "Mikä on maailman suurin aavikko?", answer: ["antarktis", "antarktinen aavikko"] },
            { question: "Kuinka monta sydäntä mustekalalla on?", answer: ["3", "kolme"] },
            { question: "Mikä on Italian pääkaupunki?", answer: ["rooma"] },
            { question: "Mikä on kemiallinen merkki kullalle?", answer: ["au"] },
            { question: "Mikä on maailman pienin valtio?", answer: ["vatikaani"] },
            { question: "Mikä on Brasilian virallinen kieli?", answer: ["portugali"] },
            { question: "Mikä on Egyptin pääkaupunki?", answer: ["kairo"] },
            { question: "Mikä on aurinkokuntamme suurin planeetta?", answer: ["jupiter"] },
            { question: "Mikä on Sveitsin pääkaupunki?", answer: ["bern"] },
            { question: "Mikä on maailman pisin joki perinteisen yleiskäsityksen mukaan?", answer: ["niili"] },
            { question: "Missä kaupungissa sijaitsee Eiffel-torni?", answer: ["pariisi"] },
            { question: "Mikä on Etelä-Korean pääkaupunki?", answer: ["seoul", "soul"] }
        ]
    },

    matkat: {

        helppo: [
            { question: "Mikä on Suomen pääkaupunki?", answer: ["helsinki"] },
            { question: "Missä maassa sijaitsee Pariisi?", answer: ["ranska"] },
            { question: "Mikä on Ruotsin pääkaupunki?", answer: ["tukholma"] },
            { question: "Missä maassa sijaitsee Rooma?", answer: ["italia"] },
            { question: "Mikä on Espanjan pääkaupunki?", answer: ["madrid"] },
            { question: "Missä maassa sijaitsee Lontoo?", answer: ["englanti", "iso-britannia", "yhdistynyt kuningaskunta"] },
            { question: "Mikä on Saksan pääkaupunki?", answer: ["berliini"] },
            { question: "Missä maassa sijaitsee Tokio?", answer: ["japani"] },
            { question: "Mikä on Norjan pääkaupunki?", answer: ["oslo"] },
            { question: "Missä maassa sijaitsee Barcelona?", answer: ["espanja"] },
            { question: "Mikä valuutta on käytössä Suomessa?", answer: ["euro", "euroa"] },
            { question: "Mikä on Tanskan pääkaupunki?", answer: ["kööpenhamina"] },
            { question: "Missä maassa sijaitsee New York?", answer: ["yhdysvallat", "usa", "yhdysvallat"] },
            { question: "Mikä on Kreikan pääkaupunki?", answer: ["ateena"] },
            { question: "Mikä on Islannin pääkaupunki?", answer: ["reykjavik", "reykjavík"] },
            { question: "Missä maassa sijaitsee Amsterdam?", answer: ["hollanti", "alankomaat"] },
            { question: "Mikä on Portugalin pääkaupunki?", answer: ["lissabon"] },
            { question: "Missä maassa sijaitsee Berliini?", answer: ["saksa"] },
            { question: "Mikä on Viron pääkaupunki?", answer: ["tallinna"] },
            { question: "Missä maassa sijaitsee Wien?", answer: ["itävalta"] }
        ],

        vaikea: [
            { question: "Mikä on Australian pääkaupunki?", answer: ["canberra"] },
            { question: "Mikä on maailman suurin valtameri?", answer: ["tyyni valtameri", "tyyni"] },
            { question: "Missä maassa sijaitsee Machu Picchu?", answer: ["peru"] },
            { question: "Mikä on Uuden-Seelannin pääkaupunki?", answer: ["wellington"] },
            { question: "Mikä on Etelä-Afrikan hallinnollinen pääkaupunki?", answer: ["pretoria"] },
            { question: "Mikä on Argentiinan pääkaupunki?", answer: ["buenos aires"] },
            { question: "Missä maassa sijaitsee Petra?", answer: ["jordania"] },
            { question: "Mikä on Marokon pääkaupunki?", answer: ["rabat"] },
            { question: "Mikä on Thaimaan pääkaupunki?", answer: ["bangkok"] },
            { question: "Missä maassa sijaitsee Angkor Wat?", answer: ["kambodža", "kambodza"] },
            { question: "Mikä on Meksikon pääkaupunki?", answer: ["méxico", "mexico", "mexico city"] },
            { question: "Mikä on Chilen pääkaupunki?", answer: ["santiago"] },
            { question: "Missä maassa sijaitsee Istanbul?", answer: ["turkki"] },
            { question: "Mikä on Intian pääkaupunki?", answer: ["new delhi", "delhi"] },
            { question: "Mikä on Kenian pääkaupunki?", answer: ["nairobi"] },
            { question: "Missä maassa sijaitsee Dubrovnik?", answer: ["kroatia"] },
            { question: "Mikä on Irlannin pääkaupunki?", answer: ["dublin"] },
            { question: "Mikä on Perun pääkaupunki?", answer: ["lima"] },
            { question: "Missä maassa sijaitsee Kilimanjaro?", answer: ["tansania"] },
            { question: "Mikä on Vietnamin pääkaupunki?", answer: ["hanoi"] }
        ]
    }
};


// =======================
//      CATCOIN-SALDO
// =======================

async function updateCoinDisplay() {
    const requestId = ++balanceRequest;
    try {
        const game = await KittySave.current();
        if (requestId === balanceRequest) coinAmount.textContent = game ? game.coins : "—";
    } catch (error) {
        if (requestId === balanceRequest) coinAmount.textContent = "—";
        console.error(error);
    }
}

// =======================
//      MENNEET MATKAT
// =======================

const countryFlags = {

    Egypti: "🇪🇬",

    Japani: "🇯🇵",

    Ranska: "🇫🇷"

};


async function showTrips() {
    const requestId = ++tripsRequest;

    tripList.replaceChildren();

    let game;

    try {

        game = await KittySave.current();

    } catch (error) {

        tripList.textContent =
            "Matkahistoriaa ei voitu lukea.";

        return;

    }


    if (requestId !== tripsRequest) return;

    // Jos aktiivista pelaajaa ei löydy

    if (!game) {

        tripList.textContent =
            "Aktiivista pelaajaa ei löytynyt.";

        return;

    }


    // Jos pelaaja ei ole vielä matkustanut

    if (game.trips.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-trips";

        empty.textContent =
            "Tässä selaimessa ei ole vielä matkahistoriaa. Nykyinen maa: " + game.country;

        tripList.appendChild(empty);

        return;

    }


    // Uusimmat matkat näytetään ensimmäisinä

    game.trips.slice().reverse().forEach(function (trip) {

        const card = document.createElement("div");

        card.className = "trip-card";


        // Maan lippu

        const icon = document.createElement("div");

        icon.className = "trip-icon";

        icon.textContent =
            (/^[A-Z]{2}$/.test(trip.code || "") ? String.fromCodePoint(...[...trip.code].map(c => 127397 + c.charCodeAt(0))) : countryFlags[trip.country]) || "✈";


        // Matkan tiedot

        const info = document.createElement("div");

        info.className = "trip-info";


        const city = document.createElement("h3");

        city.textContent = trip.destination;


        const country = document.createElement("p");

        country.textContent = trip.country;


        const date = document.createElement("p");

        date.textContent = trip.date;


        info.append(city, country, date);


        // Matkan tila

        const tripStatus = document.createElement("div");

        tripStatus.className = "trip-status";

        tripStatus.textContent = trip.status;


        // Lisätään valmis matkakortti

        card.append(icon, info, tripStatus);

        tripList.appendChild(card);

    });

}


// =======================
//         ETUSIVU
// =======================

function showHome() {

    homeView.classList.remove("hidden");

    gameView.classList.add("hidden");

    tripsView.classList.add("hidden");

    questionPanel.classList.add("hidden");

}


// =======================
//         CATCOIN
// =======================

button1.addEventListener("click", function () {
    if (checking) return;

    selectedCategory = "catcoin";

    homeView.classList.add("hidden");

    tripsView.classList.add("hidden");

    gameView.classList.remove("hidden");

    questionPanel.classList.add("hidden");

    updateCoinDisplay();

});


// =======================
//          MATKAT
// =======================

button2.addEventListener("click", function () {
    if (checking) return;

    homeView.classList.add("hidden");

    gameView.classList.add("hidden");

    tripsView.classList.remove("hidden");

    showTrips();

});


// =======================
//         TAKAISIN
// =======================

button3.addEventListener("click", function () {
    if (checking) return;

    // Jos valikko on avautunut pelin sisällä

    if (window.parent !== window) {

        window.parent.postMessage(

            "closeGameMenu",

            window.location.origin

        );

    } else {

        // Jos menu.html on avattu erillisenä sivuna

        window.location.href = "../kitty.html";

    }

});


// =======================
//       VAIKEUSTASOT
// =======================

buttonEasy.addEventListener("click", function () {

    startQuiz("helppo");

});


buttonHard.addEventListener("click", function () {

    startQuiz("vaikea");

});


// =======================
//   ALOITETAAN TIETOVISA
// =======================

// Sekoitetaan alkuperäiset kysymysindeksit, ei itse kysymyspankkia.
// Näin Python tarkistaa edelleen juuri näytetyn kysymyksen vastauksen.
function randomQuestionOrder(category, difficulty) {
    const count = questions[category][difficulty].length;
    const order = Array.from({ length: count }, (_, index) => index);

    // Fisher–Yates: jokainen kysymys esiintyy kerran kierroksella.
    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }

    // Vältetään sama aloituskysymys peräkkäisillä kierroksilla,
    // myös silloin, kun Catcoin-valikko suljetaan ja avataan uudelleen.
    try {
        const key = "kitty-cat-quiz-first:" + category + ":" + difficulty;
        const previous = sessionStorage.getItem(key);
        if (order.length > 1 && previous !== null && order[0] === Number(previous)) {
            const j = 1 + Math.floor(Math.random() * (order.length - 1));
            [order[0], order[j]] = [order[j], order[0]];
        }
        if (order.length) sessionStorage.setItem(key, String(order[0]));
    } catch (error) {
        // Sekoittaminen toimii myös, jos selaintallennus ei ole käytössä.
    }
    return order;
}


function startQuiz(difficulty) {
    if (checking) return;

    selectedDifficulty = difficulty;
    buttonEasy.setAttribute("aria-pressed", String(difficulty === "helppo"));
    buttonHard.setAttribute("aria-pressed", String(difficulty === "vaikea"));

    currentQuestion = 0;
    questionOrder = randomQuestionOrder(selectedCategory, difficulty);

    score = 0;

    answered = false;


    questionPanel.classList.remove("hidden");

    categoryTitle.textContent = "Catcoin";

    difficultyTitle.textContent =

        difficulty === "helppo"
            ? "Helppo · +100 ¢ / oikea vastaus"
            : "Vaikea · +150 ¢ / oikea vastaus";


    updateCoinDisplay();

    showQuestion();

}


// =======================
//    NÄYTETÄÄN KYSYMYS
// =======================

function showQuestion() {

    const questionList =
        questions[selectedCategory][selectedDifficulty];

    const question =
        questionList[questionOrder[currentQuestion]];


    questionNumber.textContent =

        "Kysymys " +
        (currentQuestion + 1) +
        " / " +
        questionList.length;


    questionText.textContent = question.question;


    // Tyhjennetään edellinen vastaus

    answerInput.value = "";

    answerInput.disabled = false;

    answerInput.classList.remove("hidden");


    // Tyhjennetään palaute

    feedback.textContent = "";

    feedback.style.color = "";


    checkButton.classList.remove("hidden");

    nextButton.classList.add("hidden");

    answered = false;

}


// =======================
//   TARKISTETAAN VASTAUS
// =======================

async function checkAnswer() {
    if (checking || answered || !selectedDifficulty) return;
    const questionList = questions[selectedCategory][selectedDifficulty];
    const question = questionList[questionOrder[currentQuestion]];
    if (!question) return;
    const userAnswer = answerInput.value.trim();
    if (!userAnswer) {
        feedback.textContent = "Kirjoita ensin vastaus!";
        feedback.style.color = "#9f2349";
        return;
    }
    checking = true;
    const controls = [button1, button2, button3, buttonEasy, buttonHard, checkButton, answerInput];
    controls.forEach(button => button.disabled = true);
    feedback.textContent = "Tarkistetaan vastaus…";
    try {
        const result = await KittySave.answerQuestion(selectedDifficulty, questionOrder[currentQuestion], userAnswer);
        answered = true;
        ++balanceRequest;
        coinAmount.textContent = result.player.coins;
        if (result.correct) {
            score++;
            feedback.textContent = "Oikein! Ansaitsit +" + result.reward + " Catcoinia!";
            feedback.style.color = "#245c36";
            if (window.parent !== window) {
                window.parent.postMessage("coinsUpdated", window.location.origin);
            }
        } else {
            feedback.textContent = "Väärin! Oikea vastaus: " + question.answer[0];
            feedback.style.color = "#9f2349";
        }
        checkButton.classList.add("hidden");
        nextButton.classList.remove("hidden");
        nextButton.textContent = currentQuestion === questionList.length - 1 ? "Lopeta kysymykset" : "Seuraava kysymys →";
    } catch (error) {
        feedback.textContent = error.message;
        feedback.style.color = "#9f2349";
    } finally {
        checking = false;
        controls.forEach(button => button.disabled = false);
        answerInput.disabled = answered;
    }
}


// =======================
//      TARKISTA-NAPPI
// =======================

checkButton.addEventListener("click", checkAnswer);


// =======================
//     ENTER-NÄPPÄIN
// =======================

answerInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {

        event.preventDefault();

        checkAnswer();

    }

});


// =======================
//     SEURAAVA KYSYMYS
// =======================

nextButton.addEventListener("click", function () {

    if (checking || !answered) return;


    const questionList =
        questions[selectedCategory][selectedDifficulty];


    currentQuestion++;


    if (currentQuestion < questionList.length) {

        showQuestion();

    } else {

        // Tietovisa päättyi

        questionNumber.textContent =
            "Peli suoritettu!";

        questionText.textContent =
            "Onneksi olkoon! 🐾";


        answerInput.classList.add("hidden");

        checkButton.classList.add("hidden");

        nextButton.classList.add("hidden");


        feedback.textContent =

            "Sait " + score +
            " / " + questionList.length +
            " pistettä! Hienosti pelattu!";


        feedback.style.color = "#245c36";

        updateCoinDisplay();

    }

});


// =======================
//    IKKUNAN AVAUTUMINEN
// =======================

// Avataan suoraan se näkymä,
// jonka pelaaja valitsi pelisivun yläpalkista.

updateCoinDisplay();


if (window.location.hash === "#catcoin") {

    button1.click();

} else if (window.location.hash === "#matkat") {

    button2.click();

} else {

    showHome();

}