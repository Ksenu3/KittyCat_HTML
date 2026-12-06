# Kitty Cat Traveler – käynnistä yhdellä klikkauksella

Windows-versio kouluprojektiin. HTML, CSS, JavaScript, Python/Flask ja olemassa oleva MariaDB/MySQL-tietokanta.

## Pelaa

1. Pura **koko** ZIP-paketti uuteen kansioon (älä avaa tiedostoja suoraan ZIP-paketin sisältä).
2. Avaa `KittyCat_HTML`-kansio ja kaksoisklikkaa **Kaynnista peli.bat**.
3. Ensimmäisellä kerralla anna samat palvelin-, portti-, käyttäjä- ja salasanatiedot kuin HeidiSQL:ssä. Oletusarvoina ovat `127.0.0.1`, `3306` ja `root`. Tietokannan nimi on `flight_game`. Valitse halutessasi "Muista tunnukset tällä Windows-käyttäjällä". Paina **Käynnistä peli**.
4. Ohjelma asentaa tarvittaessa Flaskin ja PyMySQL:n, tarkistaa tietokannan, käynnistää Python-palvelimen ja avaa selaimen automaattisesti. Ensimmäinen kirjastoasennus edellyttää internetyhteyttä. Seuraavalla kerralla tallennetut tunnukset käytetään automaattisesti.
5. Pidä pieni käynnistysikkuna auki pelatessa. Sulje peli sen **Sulje peli** -painikkeella. Saldo ja sijainti säilyvät SQL:ssä.

Python 3 (suositus 3.11–3.13, Tcl/Tk mukana) ja MariaDB/MySQL-palvelin pitää olla asennettuina. HeidiSQL on hallintatyökalu; sen ikkuna ei tarvitse olla auki, mutta tietokantapalvelimen on oltava käynnissä. Uusia SQL-tauluja ei tarvita, jos `pelaaja` on jo olemassa. Pelin osoite on `http://127.0.0.1:5000/` ja `/play` ohjaa samaan aloitussivuun. Älä avaa HTML-tiedostoja erikseen PyCharmilla tai Live Serverillä. Jos aikaisempi app.py on vielä käynnissä portissa 5000, sulje se ensin.

Tunnukset tallennetaan haluttaessa vain oman Windows-käyttäjän paikalliseen sovelluskansioon Windowsin DPAPI-salauksella. Ne eivät ole projektin koodissa, ZIP:ssä tai GitHubissa. Tunnukset voi vaihtaa poistamalla `connection.json`-tiedoston kansiosta `%LOCALAPPDATA%\KittyCatTraveler` ennen käynnistystä tai korjaamalla ne käynnistysikkunassa epäonnistuneen yhteystestin jälkeen.

## Mitä tallennetaan?

- Uusi pelaaja: nimi, Suomen SQL-maatieto ja 100 Catcoinia. Samannimistä vanhaa pelaajaa ei korvata; valitse Jatko.
- Oikea Catcoin-vastaus: Python tarkistaa vastauksen ja lisää SQL:ään 100 Catcoinia helposta tai 150 vaikeasta kysymyksestä. Väärä vastaus ei lisää saldoa.
- Matkustaminen: kaikki `country`-taulun maat ovat reittivalinnan lähteenä. Näytetään kerralla kolme lähintä lentoa, jotka ensisijaisesti vievät lähemmäs Thaimaata. Jos niitä on alle kolme, vapaat paikat täytetään muilla lähimailla. Vaihtoehdot vaihtuvat jokaisen lennon jälkeen. `airport`-taulusta valitaan yksi käyttökelpoinen lentokenttä per maa (ensisijaisesti suuri lentoasema). Jos maassa ei ole tällaista kenttää, sitä ei voi valita. Hinta on 30 + yksi Catcoin jokaista alkavaa 80 kilometriä kohti (Haversine-etäisyys). Tämä on pelihinta, ei oikea lentolippu tai oikea lentoreitti. Python tarkistaa saldon ja vähentää hinnan sekä päivittää maan yhdessä SQL-tapahtumassa. Noin 7 sekunnin pilvianimaatio seuraa onnistunutta ostoa. Tavoite on saapua Thaimaahan (TH), jolloin peli on voitettu; voitto näkyy myös jatkaessa. Thaimaahan saapumisen jälkeen pieni voittoikkuna tarjoaa Aloita alusta -painikkeen. Se palauttaa saman pelaajan Suomeen ja 100 Catcoiniin ja tyhjentää selaimen matkahistorian; Palaa etusivulle säilyttää voiton. Tietovisaa voi pelata uudelleen ansaitakseen lisää.
- SQL: käytetään olemassa olevaa `flight_game.pelaaja`-taulua (`id`, `nimi`, `nykyinen_maa`, `raha`). Koko matkahistoria tallennetaan pelaajakohtaisesti selaimen localStorageen. Se ei siirry selaimesta toiseen. Vanhoja selaintallennuksia ei tuoda automaattisesti.
- `pelaaja.sql` on mukana vain tiimiläiselle, jolta taulu puuttuu. Jos taulu löytyy jo, älä suorita mitään SQL-kyselyä.

## Kehittäjälle (valinnainen)

Projektin juurikansiossa voi edelleen ajaa `python -m pip install -r requirements.txt` ja `python backend/app.py`. Terveystarkistus on `/api/health`, pelaajalista `/api/players`. Flask kuuntelee vain paikallisessa osoitteessa 127.0.0.1:5000. Julkista verkkopeliä varten tarvitaan erillinen verkkopalvelin, käyttäjien tunnistautuminen ja turvallinen tietokantakonfiguraatio. Tämä on paikallinen kouluprojekti, ei julkinen moninpeli.

## Olemassa olevat SQL-taulut

Ei uusia tauluja. Alkuperäisestä ZIP:stä ei löytynyt SQL-rakennevientiä. Tämä versio käyttää kurssin Flight Game -tietokannan tavanomaisia sarakkeita:

```sql
SHOW COLUMNS FROM country;
SHOW COLUMNS FROM airport;
```

`country`: `iso_country`, `name`. `airport`: `iso_country`, `ident`, `type`, `name`, `latitude_deg`, `longitude_deg`. `pelaaja`: `id`, `nimi`, `nykyinen_maa`, `raha`. Jos käynnistystarkistus ilmoittaa puuttuvasta sarakkeesta, vertaa näitä nimiä HeidiSQL:n rakenteeseen. Älä poista tai muuta olemassa olevia tauluja. `game`, `goal` ja `goal_reached` jäävät ennalleen; voitto päätellään pelaajan sijainnista (TH).

Lentohinnan kaava on tässä versiossa valittu, koska kurssin alkuperäistä hinnoittelusääntöä ei ollut lähdetiedostoissa. Uuden version käyttö: sulje vanha käynnistysikkuna, pura tämä ZIP uuteen kansioon ja käynnistä `Kaynnista peli.bat`.

### Yhtenäinen ulkoasu
Kaikki sivut käyttävät `frontend/storage/theme.css`-tiedoston yhteisiä värejä ja typografiaa. Etusivulla ja pelaajasivuilla on pehmeät pinkin ja liilan sävyt, matkustusnäkymässä taivaansininen sekä mintunvihreät maapainikkeet.
