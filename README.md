# Kitty Cat Traveler

Kitty Cat Traveler on matkustuspeli, jossa tavoitteena on päästä Suomesta Thaimaahan. Pelissä kerätään Catcoineja vastaamalla kysymyksiin ja ostetaan niillä lentolippuja.

## Käynnistys

Tarvitaan Python 3 (Tcl/Tk mukana) ja käynnissä oleva MariaDB- tai MySQL-palvelin, jossa on kurssin `flight_game`-tietokanta.

1. Avaa projektikansio ja käynnistä `Kaynnista peli.bat`.
2. Anna tietokannan palvelin, portti, käyttäjätunnus ja salasana. Oletusarvot ovat `127.0.0.1`, `3306` ja `root`.
3. Paina Käynnistä peli. Tarvittavat Python-kirjastot asennetaan tarvittaessa (internet-yhteys tarvitaan ensimmäisellä kerralla).
4. Peli avautuu selaimessa osoitteessa `http://127.0.0.1:5000/`. Pidä käynnistysikkuna auki pelatessa.

HeidiSQL:n ei tarvitse olla auki. Jos portti 5000 on käytössä, sulje aiemmin käynnistetty pelipalvelin. Älä avaa HTML-tiedostoja suoraan selaimessa.

## Pelin säännöt

- Aloitusmaa on Suomi ja aloitussaldo 100 Catcoinia.
- Helposta oikeasta vastauksesta saa 100 ja vaikeasta 150 Catcoinia. Väärästä vastauksesta ei saa rahaa.
- Kysymysten järjestys arvotaan jokaisen tietovisakierroksen alussa.
- Pelaajalle näytetään enintään kolme matkakohdetta. Lähimmät Thaimaata kohti vievät lennot valitaan ensin; tarvittaessa vaihtoehtoja täydennetään muilla lähimailla.
- Lentohinta on 30 Catcoinia + 1 Catcoin jokaista alkavaa 80 kilometriä kohti. Etäisyys lasketaan lentokenttien koordinaateista Haversinen kaavalla.
- Peli päättyy Thaimaahan. Aloita alusta palauttaa saman pelaajan Suomeen ja 100 Catcoiniin sekä tyhjentää matkahistorian.

## Tietokanta

Peli käyttää seuraavia `flight_game`-tietokannan tauluja:

| Taulu | Sarakkeet |
| --- | --- |
| `pelaaja` | `id`, `nimi`, `nykyinen_maa`, `raha` |
| `country` | `iso_country`, `name` |
| `airport` | `iso_country`, `ident`, `type`, `name`, `latitude_deg`, `longitude_deg` |

Jos `pelaaja`-taulu puuttuu, suorita `pelaaja.sql` HeidiSQL:ssä. Muita tauluja ei tarvitse muuttaa. Lentokentättömät maat eivät näy matkavaihtoehtoina. Pelaajan nimi, saldo ja sijainti tallennetaan SQL:ään; matkahistoria säilyy kyseisen selaimen paikallisessa tallennustilassa. Vanhat selaintallennukset eivät siirry automaattisesti. Samannimistä pelaajaa ei luoda uudelleen, vaan peliä jatketaan Jatko-valikosta.

## Projektin rakenne

- `frontend/`: HTML, CSS ja JavaScript
- `frontend/storage/theme.css`: yhteiset tyylit
- `backend/`: Flask, tietokantayhteys, matkustus ja kysymysten tarkistus
- `launcher.py`: pelin käynnistys Windowsissa

Palvelimen voi käynnistää myös projektikansiosta:

```bash
python -m pip install -r requirements.txt
python backend/app.py
```

Tietokantayhteyden voi tarkistaa osoitteesta `/api/health`. Palvelin on tarkoitettu paikalliseen käyttöön, eikä pelaajilla ole salasanasuojausta. Julkinen verkkopeli vaatisi erillisen palvelimen ja käyttäjien tunnistautumisen.

Tietokantatunnuksia ei tallenneta projektikansioon. Halutessa ne tallentuvat Windowsin käyttäjäkohtaiseen sovelluskansioon DPAPI-salauksella. Tallennetut tunnukset voi vaihtaa poistamalla `%LOCALAPPDATA%\KittyCatTraveler\connection.json` ennen käynnistystä.
