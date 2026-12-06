"""Matkakohteet kurssin olemassa olevista country- ja airport-tauluista."""
from functools import lru_cache
from math import radians, sin, cos, asin, sqrt, ceil, isfinite
from database import get_connection

START = 'FI'
GOAL = 'TH'
# Yhteensopivuus vanhan version suomenkielisten tallennusten kanssa.
ALIASES = {'suomi': 'FI', 'egypti': 'EG', 'japani': 'JP', 'ranska': 'FR',
           'thaimaa': 'TH', 'ruotsi': 'SE', 'viro': 'EE', 'saksa': 'DE'}


def schema_check(cursor):
    cursor.execute('SELECT id, nimi, nykyinen_maa, raha FROM pelaaja LIMIT 0')
    cursor.execute('SELECT iso_country, name FROM country LIMIT 0')
    cursor.execute('SELECT iso_country, ident, type, name, latitude_deg, longitude_deg FROM airport LIMIT 0')


@lru_cache(maxsize=1)
def catalog():
    """Yksi edustava lentokenttä per maa, ensisijaisesti suuri lentoasema."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute('SELECT iso_country, name FROM country ORDER BY name')
            countries = {str(r['iso_country']).upper(): {'code': str(r['iso_country']).upper(), 'name': r['name'], 'airport': None} for r in cur.fetchall()}
            cur.execute("""
                SELECT iso_country, ident, name, latitude_deg, longitude_deg
                FROM airport
                WHERE type IN ('large_airport','medium_airport','small_airport')
                  AND latitude_deg IS NOT NULL AND longitude_deg IS NOT NULL
                ORDER BY CASE type WHEN 'large_airport' THEN 0 WHEN 'medium_airport' THEN 1 ELSE 2 END, ident
            """)
            for row in cur.fetchall():
                country = countries.get(str(row['iso_country']).upper())
                if not country or country['airport'] is not None:
                    continue
                try:
                    lat, lon = float(row['latitude_deg']), float(row['longitude_deg'])
                except (ValueError, TypeError):
                    continue
                if not (isfinite(lat) and isfinite(lon) and -90 <= lat <= 90 and -180 <= lon <= 180):
                    continue
                country['airport'] = {'name': row['name'], 'ident': row['ident'], 'lat': lat, 'lon': lon}
    return countries


def country_code(value, countries):
    if not isinstance(value, str):
        return None
    key = value.strip().casefold()
    if key.upper() in countries:
        return key.upper()
    if ALIASES.get(key) in countries:
        return ALIASES[key]
    return next((code for code, c in countries.items() if str(c['name']).casefold() == key), None)


def quote(origin, target):
    """Pelihinta: 30 + yksi Catcoin jokaista alkavaa 80 km kohti."""
    a, b = origin['airport'], target['airport']
    if not a or not b:
        return None
    lat1, lat2, dlat, dlon = map(radians, (a['lat'], b['lat'], b['lat'] - a['lat'], b['lon'] - a['lon']))
    h = sin(dlat / 2)**2 + cos(lat1)*cos(lat2)*sin(dlon / 2)**2
    km = 6371 * 2 * asin(sqrt(max(0, min(1, h))))
    return {'distance': round(km), 'price': 30 + ceil(km / 80)}


def player_view(player, countries):
    code = country_code(player['country'], countries)
    return {**player, 'country_code': code, 'won': code == GOAL}



def next_destinations(origin, countries):
    """Kolme lähintä lentoa, ensisijaisesti kohti Thaimaan tavoitetta."""
    if origin == GOAL or origin not in countries or GOAL not in countries:
        return []
    current = countries[origin]
    goal = countries[GOAL]
    remaining = quote(current, goal)
    if remaining is None:
        return []
    candidates = []
    for code, target in countries.items():
        if code == origin:
            continue
        flight = quote(current, target)
        to_goal = quote(target, goal)
        if flight is None or to_goal is None:
            continue
        forward = to_goal['distance'] < remaining['distance'] or code == GOAL
        item = {'code': code, 'name': target['name'],
                'airport': target['airport']['name'], **flight}
        candidates.append((not forward, flight['distance'], code, item))
    candidates.sort(key=lambda row: row[:3])
    return [row[3] for row in candidates[:3]]
