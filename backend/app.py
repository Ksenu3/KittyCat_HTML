#       MATKUSTAMINEN


from flask import Flask, request, jsonify
from database import get_connection
from getpass import getpass
import pymysql
import os

app = Flask(_name_)

# Pelaajan tietojen hakeminen
PLAYER_SQL = """
    SELECT id, nimi AS name,
           nykyinen_maa AS country,
           raha AS coins
    FROM pelaaja
"""
@app.route("/api/travel", methods=["POST"])
def travel():

    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify({"error": "Virheelliset tiedot"}), 400

    nimi = data.get("name")
    maa = data.get("country")

    if not isinstance(nimi, str) or not nimi.strip():
        return jsonify({"error": "Pelaaja puuttuu"}), 400

    if maa not in ["Egypti", "Japani", "Ranska"]:
        return jsonify({
            "error": "Virheellinen matkakohde"
        }), 400

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute("""
                UPDATE pelaaja
                SET nykyinen_maa = %s
                WHERE nimi = %s
            """, (maa, nimi))

            cursor.execute(
                PLAYER_SQL + " WHERE nimi = %s",
                (nimi,)
            )

            player = cursor.fetchone()

        conn.commit()

    if player is None:
        return jsonify({
            "error": "Pelaajaa ei löytynyt"
        }), 404

    return jsonify(player)