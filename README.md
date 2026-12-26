# Casamento Léo & Millene



![Tela inicial do site do casamento de Léo e Millene](https://s0.wp.com/mshots/v1/https%3A%2F%2Fadalbertojr-code.github.io%2Fcasamento-leo-e-millene%2F?w=1200)

Convite online criado para o casamento do Léo e da Millene. O site reúne a história do casal, informações da cerimônia, confirmação de presença e lista de presentes.

## Minha participação

Eu conduzi o projeto: defini o que o convite precisava oferecer, escolhi e forneci as fotos e artes, passei referências visuais e revisei as versões até chegar ao resultado aprovado pelo casal. As decisões finais de conteúdo e aparência foram minhas e do casal.

## Tecnologias

- HTML, CSS e JavaScript, sem framework ou etapa de compilação.
- Firebase Authentication para o acesso ao painel dos noivos.
- Firebase Realtime Database para RSVP e reservas compartilhadas.
- GitHub Pages para hospedagem. O workflow em `.github/workflows/deploy.yml` publica a branch `master`.

## Estrutura

- `index.html`: convite e seções do site.
- `painel.html`: acesso dos noivos às confirmações e reservas.
- `js/config.js`: datas, contatos, locais, música e lista de presentes.
- `js/`: comportamento do site, RSVP, reservas, autenticação e painel.
- `css/`: estilos gerais, das seções e responsivos.
- `assets/`: fotos, artes e áudio usados no convite.

## Dados do evento

- Chá de panela: 18 de julho de 2027, às 16h.
- Casamento: 18 de setembro de 2027, às 15h.
- Prazo para confirmar presença: 10 de agosto de 2027.
- Os dados editáveis ficam em `js/config.js`.

## Como abrir localmente

É possível abrir `index.html` diretamente para conferir o visual. Para testar as chamadas ao Firebase, use um servidor local, pois o navegador restringe algumas requisições em arquivos abertos pelo protocolo `file://`.

## Firebase e permissões

O site usa o Realtime Database configurado para este projeto. As regras atuais devem ser mantidas no Console do Firebase; elas não são publicadas junto com o site.

- `/reservas`: leitura pública para mostrar os itens escolhidos. O site cria uma conta anônima no Firebase para cada navegador que reserva; essa identidade pode criar e cancelar as próprias reservas. A conta autenticada dos noivos pode alterar ou apagar qualquer reserva.
- `/rsvp`: leitura exige autenticação. O envio de respostas é público para que os convidados não precisem criar conta; as regras verificam a presença de `nome` e `quando`.
- A raiz do banco não deve conceder leitura ou escrita pública.

As regras atualmente usadas no banco são:

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "reservas": {
      ".read": true,
      "$item": {
        ".write": "auth != null && (auth.token.email === 'painel@leoemillene.com' || (!data.exists() && newData.exists() && newData.child('uid').val() === auth.uid) || (data.child('livre').val() === true && newData.child('uid').val() === auth.uid) || (!newData.exists() && data.child('uid').val() === auth.uid))",
        ".validate": "!newData.exists() || (newData.hasChild('t') && newData.child('t').isNumber())"
      }
    },
    "rsvp": {
      ".read": "auth != null",
      ".write": true,
      "$id": {
        ".validate": "newData.hasChild('nome') && newData.hasChild('quando')"
      }
    }
  }
}
```

No Firebase Console, habilite **Authentication → Provedores → Anônimo** para que os convidados recebam uma identidade sem precisar criar conta. Reservas feitas antes desta mudança não têm UID de dono; elas continuam podendo ser removidas pelo painel dos noivos, mas não pelo aparelho do convidado.

As regras do Realtime Database são a barreira de autorização dos dados. A chave Web do Firebase identifica o projeto e pode aparecer no JavaScript enviado ao navegador; ela não substitui as regras nem deve ser tratada como senha. Não inclua credenciais de conta de serviço ou outras chaves privadas no frontend. [Documentação do Firebase sobre chaves de API](https://firebase.google.com/docs/projects/api-keys)

O RSVP público pode receber envios automatizados; este site não tem backend próprio nem limite global de tentativas. Isso é uma limitação conhecida da implementação atual.

## Publicação

O GitHub Actions publica o site quando há um push para `master`. O workflow usa as variáveis `FIREBASE_URL` e `FIREBASE_KEY` configuradas nos secrets do repositório para preencher a configuração durante o deploy. A chave Web não é uma senha; as permissões continuam dependendo das regras acima.

## Música

O arquivo configurado é `assets/musica.mp3`, identificado no site como “Amor e Fé (instrumental)”. A licença da gravação não está documentada neste repositório. O endereço do GitHub Pages é público, então o uso privado pretendido não torna o arquivo inacessível ao público. Para manter o áudio publicado, confirme que a licença permite esse uso; caso contrário, substitua-o por uma faixa autorizada ou remova a música.

## Segurança e limites

- O painel usa Firebase Authentication; a senha é enviada diretamente ao serviço de autenticação do Firebase.
- O token de sessão fica no `localStorage` do navegador e é renovado pelo código do site.
- O bloqueio de tentativas de login é local ao navegador. Não equivale a rate limit no servidor.
- A Content Security Policy está em tags `<meta>`. Diretivas que exigem cabeçalhos HTTP, como `frame-ancestors`, precisam ser configuradas pelo provedor e não são aplicadas por essa meta tag.
- Não há suíte de testes automatizados neste repositório. As verificações descritas devem ser feitas em navegador e no Firebase antes de alterações de produção.

## Processo

Eu conduzi o escopo, as referências visuais e as revisões; as escolhas finais de conteúdo e aparência foram feitas por mim e pelo casal.

## Demonstração

**Site ao vivo:** https://adalbertojr-code.github.io/casamento-leo-e-millene/

## Autor

Desenvolvido por [Adalberto Júnior](https://github.com/adalbertojr-code).

