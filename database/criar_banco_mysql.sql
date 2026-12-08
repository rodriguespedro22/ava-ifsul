-- Cria o banco e o usuário da aplicação no MySQL 8 (perfil "mysql").
-- As tabelas são criadas pelo Hibernate na primeira execução (ddl-auto: update) e o seed roda sozinho.
-- TROQUE a senha abaixo antes de rodar; depois informe a mesma em $env:DB_PASSWORD. Não versione a senha real.

CREATE DATABASE IF NOT EXISTS apnp
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'apnp'@'localhost' IDENTIFIED BY 'troque-esta-senha';
GRANT ALL PRIVILEGES ON apnp.* TO 'apnp'@'localhost';
FLUSH PRIVILEGES;

-- Índices (criados pelo Hibernate junto com as tabelas, a partir das anotações @Index das entidades; nada a rodar aqui).
-- Em um banco que já existia, ddl-auto: update também cria os que faltarem. Equivalente em SQL, se preferir aplicar à mão:
--   CREATE INDEX idx_atividades_secao_ordem ON atividades (secao_id, ordem);
--   CREATE INDEX idx_atividades_vencimento ON atividades (vencimento);
--   CREATE INDEX idx_atividades_fechamento ON atividades (fechamento);
--   CREATE INDEX idx_tentativas_questionario_aluno_estado ON tentativas (questionario_id, aluno_id, estado);
-- Já existiam (UNIQUE): matriculas (usuario_id, curso_id) e envios (tarefa_id, aluno_id), que também servem de índice de busca.
