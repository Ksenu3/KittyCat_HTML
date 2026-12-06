-- Vain jos pelaaja-taulu puuttuu. Ei poista tai korvaa tauluja.
USE flight_game;
CREATE TABLE IF NOT EXISTS pelaaja (
    id INT(11) NOT NULL AUTO_INCREMENT,
    nimi VARCHAR(50) DEFAULT NULL,
    nykyinen_maa VARCHAR(100) DEFAULT NULL,
    raha INT(11) DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY nimi (nimi)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
