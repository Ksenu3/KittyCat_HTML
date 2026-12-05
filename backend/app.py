from flask import Flask, request, jsonify
from database import get_connection
from getpass import getpass
import pymysql
import os

app = Flask(__name__)

# Pelaajan tietojen hakeminen
PLAYER_SQL = """
    SELECT id, nimi AS name,
           nykyinen_maa AS country,
           raha AS coins
    FROM pelaaja
"""


@app.route("/api/players", methods=["GET"])
def get_players():

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(PLAYER_SQL)
            players = cursor.fetchall()

    return jsonify(players)

@app.route("/api/load/<name>", methods=["GET"])
def load_player(name):

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                PLAYER_SQL + " WHERE nimi = %s",
                (name,)
            )

            player = cursor.fetchone()

    if player is None:
        return jsonify({
            "error": "Pelaajaa ei löytynyt"
        }), 404

    return jsonify(player)
