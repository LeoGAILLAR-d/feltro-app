-- Comptes Feltro dans la base Neon. À lancer une seule fois, dans l'éditeur SQL de Neon.
-- Tout est dans un schéma à part : aucune autre table n’est lue ni modifiée.
create schema if not exists feltro;
create table if not exists feltro.comptes (
  id text primary key,
  email text not null unique,
  cree bigint not null,
  maj bigint not null default 0,
  progres jsonb
);
create table if not exists feltro.codes (
  id text primary key,
  sceau text not null,
  fin bigint not null,
  essais int not null default 0
);
