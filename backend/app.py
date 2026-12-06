"""Kitty Cat Traveler: Flask API, olemassa oleva pelaaja-taulu."""
import json
import os
from getpass import getpass
from pathlib import Path

import pymysql
from flask import Flask, jsonify, request, redirect, url_for
from database import get_connection
from routes import catalog, country_code, quote, player_view, schema_check, next_destinations, START, GOAL

BASE = Path(__file__).resolve().parent
app = Flask(__name__, static_folder=str(BASE.parent / "frontend"),
            static_url_path="/frontend")
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024

PLAYER_SQL = """
    SELECT id, nimi AS name, COALESCE(nykyinen_maa, 'Suomi') AS country,
           COALESCE(raha, 100) AS coins
    FROM pelaaja
"""
QUESTIONS = json.loads((BASE / "questions.json").read_text(encoding="utf-8"))
QUIZ_REWARDS = {"helppo": 100, "vaikea": 150}


def error(message, code):
    return jsonify(error=message), code


def payload():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def valid_name(value):
    return value.strip() if isinstance(value, str) and 0 < len(value.strip()) <= 50 else None


@app.errorhandler(pymysql.MySQLError)
def database_error(exc):
    app.logger.error("Tietokantavirhe: %s", type(exc).__name__)
    return error("Tietokantayhteys tai SQL-kysely epäonnistui. Tarkista palvelin, tunnukset sekä pelaaja-, country- ja airport-taulut.", 503)


@app.route("/")
@app.route("/play")
def play():
    # Redirect rather than render the HTML at an alias: relative assets and
    # navigation must resolve under /frontend/1index/.
    return redirect(url_for("static", filename="1index/index.html"))


@app.route("/api/health")
def health():
    with get_connection() as conn:
        with conn.cursor() as cursor:
            schema_check(cursor)
    return jsonify(ok=True, service="kitty-cat-traveler-launcher-v3")


@app.route("/api/players", methods=["POST"])
def create_player():
    name = valid_name(payload().get("name"))
    if not name:
        return error("Anna kelvollinen pelaajan nimi (1–50 merkkiä).", 400)
    countries = catalog()
    if START not in countries or not countries[START]["airport"] or GOAL not in countries or not countries[GOAL]["airport"]:
        return error("Suomen tai Thaimaan lentokenttä puuttuu tietokannasta.", 503)
    try:
        with get_connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute("INSERT INTO pelaaja (nimi, nykyinen_maa, raha) VALUES (%s, %s, %s)", (name, countries[START]["name"], 100))
                player_id = cursor.lastrowid
                cursor.execute(PLAYER_SQL + " WHERE id = %s", (player_id,))
                player = cursor.fetchone()
            conn.commit()
    except pymysql.err.IntegrityError as exc:
        if exc.args[0] == 1062:
            return error("Pelaaja on jo olemassa. Käytä Jatko-valintaa.", 409)
        raise
    return jsonify(player_view(player, countries)), 201


@app.route("/api/players")
def get_players():
    with get_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(PLAYER_SQL + " ORDER BY id")
            return jsonify(cursor.fetchall())


@app.route("/api/load/<path:name>")
@app.route("/api/player")
def load_player(name=None):
    name = valid_name(name if name is not None else request.args.get("name"))
    if not name:
        return error("Anna pelaajan nimi.", 400)
    with get_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(PLAYER_SQL + " WHERE nimi = %s", (name,))
            player = cursor.fetchone()
    if player is None:
        return error("Pelaajaa ei löytynyt.", 404)
    return jsonify(player_view(player, catalog()))


@app.route("/api/coins", methods=["POST"])
def earn_coin():
    data = payload()
    name = valid_name(data.get("name"))
    difficulty, index, answer = data.get("difficulty"), data.get("question"), data.get("answer")
    if not name:
        return error("Pelaaja puuttuu.", 400)
    if not isinstance(difficulty, str) or difficulty not in QUIZ_REWARDS or difficulty not in QUESTIONS or type(index) is not int or not isinstance(answer, str) or not answer.strip():
        return error("Virheellinen kysymys tai vastaus.", 400)
    items = QUESTIONS[difficulty]
    if not 0 <= index < len(items):
        return error("Virheellinen kysymys.", 400)
    correct = any(answer.strip().casefold() == item.casefold() for item in items[index]["answer"])
    reward = QUIZ_REWARDS[difficulty] if correct else 0
    with get_connection() as conn:
        with conn.cursor() as cursor:
            if correct:
                cursor.execute("UPDATE pelaaja SET raha = COALESCE(raha, 100) + %s WHERE nimi = %s", (reward, name))
            cursor.execute(PLAYER_SQL + " WHERE nimi = %s", (name,))
            player = cursor.fetchone()
        conn.commit()
    if player is None:
        return error("Pelaajaa ei löytynyt.", 404)
    return jsonify(correct=correct, reward=reward, player=player_view(player, catalog()))


@app.route("/api/destinations")
def destinations():
    name = valid_name(request.args.get("name"))
    if not name:
        return error("Pelaaja puuttuu.", 400)
    countries = catalog()
    with get_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(PLAYER_SQL + " WHERE nimi = %s", (name,))
            player = cursor.fetchone()
    if player is None:
        return error("Pelaajaa ei löytynyt.", 404)
    origin = country_code(player["country"], countries)
    if origin is None or not countries[origin]["airport"]:
        return error("Nykyistä maata tai sen lentokenttää ei löydy tietokannasta.", 409)
    if GOAL not in countries or not countries[GOAL]["airport"]:
        return error("Thaimaan lentokenttä puuttuu tietokannasta.", 503)
    return jsonify(player=player_view(player, countries),
                   destinations=next_destinations(origin, countries))


@app.route("/api/travel", methods=["POST"])
def travel():
    data = payload()
    name, code = valid_name(data.get("name")), data.get("country")
    if not name:
        return error("Pelaaja puuttuu.", 400)
    countries = catalog()
    if not isinstance(code, str) or code not in countries:
        return error("Virheellinen matkakohde.", 400)
    with get_connection() as conn:
        with conn.cursor() as cursor:
            # Lukitaan rivi, jotta rinnakkaiset lennot eivät kuluta samaa saldoa.
            cursor.execute(PLAYER_SQL + " WHERE nimi = %s FOR UPDATE", (name,))
            player = cursor.fetchone()
            if player is None:
                return error("Pelaajaa ei löytynyt.", 404)
            origin = country_code(player["country"], countries)
            if origin == GOAL:
                return error("Olet jo saavuttanut Thaimaan ja voittanut pelin!", 409)
            if origin is None or origin == code:
                return error("Valitse toinen matkakohde.", 400)
            if code not in {item["code"] for item in next_destinations(origin, countries)}:
                return error("Valitse yksi kolmesta tarjotusta matkakohteesta.", 409)
            target = countries[code]
            q = quote(countries[origin], target)
            if q is None:
                return error("Matkakohteessa ei ole käytettävissä olevaa lentokenttää.", 400)
            cost = q["price"]
            if data.get("origin") != origin or type(data.get("price")) is not int or data["price"] != cost:
                return error("Lähtömaa tai hinta muuttui. Valitse matka uudelleen.", 409)
            if player["coins"] < cost:
                return error(f"Catcoinit eivät riitä. Tarvitset vielä {cost - player['coins']} Catcoinia.", 409)
            # Maa ja saldo tallentuvat samassa SQL-tapahtumassa.
            cursor.execute("UPDATE pelaaja SET nykyinen_maa = %s, raha = %s WHERE id = %s",
                           (target["name"], player["coins"] - cost, player["id"]))
            player["country"] = target["name"]
            player["coins"] -= cost
        conn.commit()
    return jsonify(**player_view(player, countries), cost=cost,
                   airport=target["airport"]["name"], distance=q["distance"])


@app.route("/api/restart", methods=["POST"])
def restart_player():
    name = valid_name(payload().get("name"))
    if not name:
        return error("Pelaaja puuttuu.", 400)
    countries = catalog()
    if START not in countries or not countries[START]["airport"]:
        return error("Suomen lentokenttä puuttuu tietokannasta.", 503)
    with get_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(PLAYER_SQL + " WHERE nimi = %s FOR UPDATE", (name,))
            player = cursor.fetchone()
            if player is None:
                return error("Pelaajaa ei löytynyt.", 404)
            if country_code(player["country"], countries) != GOAL:
                return error("Pelin voi aloittaa alusta tästä toiminnosta vasta voiton jälkeen.", 409)
            cursor.execute("UPDATE pelaaja SET nykyinen_maa = %s, raha = %s WHERE id = %s",
                           (countries[START]["name"], 100, player["id"]))
            player["country"] = countries[START]["name"]
            player["coins"] = 100
        conn.commit()
    return jsonify(player_view(player, countries))


if __name__ == "__main__":
    if "DB_USER" not in os.environ:
        os.environ["DB_USER"] = input("Tietokannan käyttäjätunnus: ").strip()
    if "DB_PASSWORD" not in os.environ:
        os.environ["DB_PASSWORD"] = getpass("Tietokannan salasana: ")
    app.run(host="127.0.0.1", port=5000, debug=False, use_reloader=False)
