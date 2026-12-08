-- Cria o banco e o usuário da aplicação no MySQL 8 (perfil "mysql").
-- As tabelas são criadas pelo Hibernate na primeira execução (ddl-auto: update) e o seed roda sozinho.
-- TROQUE a senha abaixo antes de rodar; depois informe a mesma em $env:DB_PASSWORD. Não versione a senha real.

CREATE DATABASE IF NOT EXISTS apnp
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'apnp'@'localhost' IDENTIFIED BY 'troque-esta-senha';
GRANT ALL PRIVILEGES ON apnp.* TO 'apnp'@'localhost';
FLUSH PRIVILEGES;
