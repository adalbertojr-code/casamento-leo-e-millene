# Instruções do projeto

Site do casamento de Léo e Millene, feito com HTML, CSS e JavaScript e publicado no GitHub Pages.

## Ao alterar o projeto

- Preserve os textos, as imagens e a identidade visual aprovados pelo casal.
- Confira `LEIA-ME.md` e `js/config.js` antes de mudar datas, RSVP, presentes ou Firebase.
- Nunca coloque senhas, tokens privados ou credenciais de conta de serviço no frontend.
- Não enfraqueça as regras do Firebase para contornar erros de autorização.
- Descreva as contribuições e a autoria dos commits de forma fiel. O projeto foi conduzido pelo titular, com apoio de ferramentas de IA em implementação, depuração e documentação.

## Publicação

O workflow `.github/workflows/deploy.yml` publica a branch `master` no GitHub Pages. As variáveis de configuração do Firebase são inseridas durante o deploy.
