#UUSI PELI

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

@app.route("/api/players", methods=["POST"])
def create_player():

    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify({"error": "Virheelliset tiedot"}), 400

    nimi = data.get("name", "")

    if not isinstance(nimi, str):
        return jsonify({"error": "Virheellinen nimi"}), 400

    nimi = nimi.strip()

    if not nimi or len(nimi) > 50:
        return jsonify({"error": "Anna kelvollinen nimi"}), 400

    try:
        with get_connection() as conn:
            with conn.cursor() as cursor:

                cursor.execute("""
                    INSERT INTO pelaaja
                    (nimi, nykyinen_maa, raha)
                    VALUES (%s, %s, %s)
                """, (nimi, "Suomi", 100))

                cursor.execute(
                    PLAYER_SQL + " WHERE id = %s",
                    (cursor.lastrowid,)
                )

                player = cursor.fetchone()

            conn.commit()

    except pymysql.err.IntegrityError as error:
        if error.args[0] == 1062:
            return jsonify({
                "error": "Pelaaja on jo olemassa"
            }), 409
        raise

    return jsonify(player), 201


