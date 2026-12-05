import pymysql
import os


def get_connection():
    return pymysql.connect(
        host="127.0.0.1",
        port=3306,
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database="flight_game",
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor
    )