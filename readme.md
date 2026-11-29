# 🌐 CYBER-WEATHER 3.0 — Neo Atmosfera

Interface de monitoramento meteorológico global com estética cyberpunk (*Neo Atmosfera*), desenvolvida do zero com **HTML5**, **CSS3** e **JavaScript Vanilla**.

🔗 **Acesse o projeto online:** [Clique aqui para abrir](https://carlosaraujo777.github.io/cyber-weather/)

---

## ⚡ Funcionalidades

- **Telemetria em Tempo Real:** Consulta dados climáticos atuais e previsão para as próximas 6 horas via **Open-Meteo API** (temperatura, sensação térmica, umidade, vento e ciclo dia/noite).
- **Geocodificação Inteligente:** Busca global de cidades com sugestões instantâneas e coordenadas geográficas (`LAT / LON`).
- **Cidades Favoritas (`localStorage`):** Salve e acesse seus locais favoritos com um clique, mantendo os dados salvos no navegador.
- **Visual Dinâmico:** O tema da interface reage automaticamente às condições climáticas e ao período do dia (**Modo Dia**, **Modo Noite** e **Chuva/Tempestade** com partículas animadas).
- **Efeito Parallax & Glitch:** Camadas de profundidade que reagem ao movimento do mouse e animações glitch estilo HUD futurista ao interagir com os cartões.
- **Áudio Sintetizado:** Efeitos sonoros gerados nativamente no navegador com a **Web Audio API** sem arquivos externos.

---

## 🛠️ Tecnologias Utilizadas

- **HTML5** (Estrutura semântica e acessibilidade com atributos ARIA)
- **CSS3** (Animações `@keyframes`, `clip-path`, Grid/Flexbox e temas dinâmicos)
- **JavaScript ES6+** (`async/await`, `Fetch API`, `DocumentFragment`, `localStorage` e `Web Audio API`)
- **Open-Meteo API** (Previsão do tempo e geolocalização)

---

## 🚀 Como rodar localmente

1. Clone este repositório:
   ```bash
   git clone [https://github.com/carlosaraujo777/cyber-weather.git](https://github.com/carlosaraujo777/cyber-weather.git)